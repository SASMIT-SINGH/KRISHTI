from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any

import numpy as np

logger = logging.getLogger(__name__)

BASE_DIR = Path(__file__).resolve().parent
DEFAULT_RAG_FILE = BASE_DIR / "crop_advisory_rag.jsonl"
EMBEDDING_MODEL_NAME = "intfloat/multilingual-e5-small"


def _row_mentions_excluded(raw_line: str, row: dict[str, Any]) -> bool:
    if "silver scurf" in raw_line.lower():
        return True
    serialized = json.dumps(row, ensure_ascii=False).lower()
    return "silver scurf" in serialized


class CropRAG:
    """Lightweight NumPy-backed RAG retriever using multilingual-e5-small on CPU."""

    def __init__(self, rag_path: str | Path | None = None) -> None:
        if rag_path is None:
            resolved_path = DEFAULT_RAG_FILE
        else:
            candidate = Path(rag_path)
            resolved_path = candidate if candidate.is_absolute() else (BASE_DIR / candidate).resolve()

        self.rag_path = resolved_path
        self.chunks: list[dict[str, str]] = []
        self.embeddings: np.ndarray | None = None
        self.model: Any = None

        if not self.rag_path.is_file():
            logger.warning("RAG knowledge file not found at %s; running without RAG context.", self.rag_path)
            return

        loaded_chunks: list[dict[str, str]] = []
        with self.rag_path.open("r", encoding="utf-8") as fh:
            for line_num, raw_line in enumerate(fh, start=1):
                line = raw_line.strip()
                if not line:
                    continue
                try:
                    row = json.loads(line)
                except json.JSONDecodeError:
                    logger.warning("Skipping malformed JSONL row at line %d in %s.", line_num, self.rag_path)
                    continue

                if not isinstance(row, dict):
                    continue
                if _row_mentions_excluded(line, row):
                    continue

                text = str(row.get("text", "")).strip()
                if not text:
                    continue
                source = str(row.get("source", "Verified Agricultural Advisory")).strip() or "Verified Agricultural Advisory"
                loaded_chunks.append({"text": text, "source": source})

        if not loaded_chunks:
            logger.warning("No usable RAG chunks loaded from %s; running without RAG context.", self.rag_path)
            return

        from sentence_transformers import SentenceTransformer

        self.model = SentenceTransformer(EMBEDDING_MODEL_NAME, device="cpu")
        passages = [f"passage: {chunk['text']}" for chunk in loaded_chunks]
        vectors = self.model.encode(
            passages,
            batch_size=32,
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        vectors = np.asarray(vectors, dtype=np.float32)
        norms = np.linalg.norm(vectors, axis=1, keepdims=True)
        norms = np.where(norms == 0.0, 1.0, norms)
        self.embeddings = vectors / norms
        self.chunks = loaded_chunks
        logger.info("Loaded %d RAG chunks from %s.", len(self.chunks), self.rag_path)

    def retrieve(
        self,
        query: str,
        vision_label: str = "",
        top_k: int = 4,
        min_score: float = 0.72,
    ) -> str:
        if not self.chunks or self.embeddings is None or self.model is None or top_k <= 0:
            return ""

        parts = [part.strip() for part in (vision_label, query) if part and part.strip()]
        if not parts:
            return ""
        combined_query = " ".join(parts)

        query_vec = self.model.encode(
            f"query: {combined_query}",
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
        query_vec = np.asarray(query_vec, dtype=np.float32).reshape(-1)
        norm = float(np.linalg.norm(query_vec))
        if norm == 0.0:
            return ""
        query_vec = query_vec / norm

        scores = self.embeddings @ query_vec
        ranked_indices = np.argsort(scores)[::-1]

        matched: list[str] = []
        for idx in ranked_indices:
            score = float(scores[idx])
            if score < min_score:
                break
            chunk = self.chunks[int(idx)]
            matched.append(f"Source: {chunk['source']}\n{chunk['text']}")
            if len(matched) >= top_k:
                break

        return "\n\n".join(matched)
