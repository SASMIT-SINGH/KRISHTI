param(
    [switch]$Mock
)

$ErrorActionPreference = "Stop"

if (-not $env:LLM_BASE_URL) { $env:LLM_BASE_URL = "http://localhost:11434/v1" }
if (-not $env:LLM_API_KEY) { $env:LLM_API_KEY = "ollama" }
if (-not $env:LLM_MODEL) { $env:LLM_MODEL = "crop-advisor" }
if (-not $env:MODEL_PATH) { $env:MODEL_PATH = "./plant_vision_model" }
if (-not $env:RAG_PATH) { $env:RAG_PATH = "./crop_advisory_rag.jsonl" }
if (-not $env:GENERATION_TIMEOUT) { $env:GENERATION_TIMEOUT = "25.0" }
if (-not $env:OLLAMA_NUM_PARALLEL) { $env:OLLAMA_NUM_PARALLEL = "2" }

$AppTarget = if ($Mock) { "mock_app:app" } else { "app:app" }

Push-Location $PSScriptRoot
try {
    $VenvUvicorn = Join-Path (Split-Path $PSScriptRoot -Parent) ".venv\Scripts\uvicorn.exe"
    $LocalVenvUvicorn = Join-Path $PSScriptRoot ".venv\Scripts\uvicorn.exe"

    if (Test-Path $LocalVenvUvicorn) {
        & $LocalVenvUvicorn $AppTarget --host 0.0.0.0 --port 8000
    } elseif (Test-Path $VenvUvicorn) {
        & $VenvUvicorn $AppTarget --host 0.0.0.0 --port 8000
    } else {
        uvicorn $AppTarget --host 0.0.0.0 --port 8000
    }
}
finally {
    Pop-Location
}
