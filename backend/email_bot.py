import email
import imaplib
import os
import smtplib
import time
from email.header import decode_header
from email.message import EmailMessage
from email.utils import parseaddr

import requests

# --- Configuration via Environment Variables ---
GMAIL_USER = os.getenv("GMAIL_USER", "kristi.helpmail@gmail.com")
GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")
API_BASE_URL = os.getenv("API_BASE_URL", "http://localhost:8000").rstrip("/")
POLL_INTERVAL = int(os.getenv("POLL_INTERVAL", "10"))

IMAP_HOST = "imap.gmail.com"
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 465
IMAGE_EXTS = (".jpg", ".jpeg", ".png", ".webp")


def decode_mime_text(value: str) -> str:
    if not value:
        return ""
    parts = decode_header(value)
    decoded = []
    for chunk, encoding in parts:
        if isinstance(chunk, bytes):
            decoded.append(chunk.decode(encoding or "utf-8", errors="replace"))
        else:
            decoded.append(chunk)
    return "".join(decoded).strip()


def extract_email_parts(msg):
    """Return (plain_text_body, list_of_(filename, bytes, content_type))."""
    body_parts = []
    images = []

    if msg.is_multipart():
        for part in msg.walk():
            disposition = str(part.get("Content-Disposition") or "").lower()
            content_type = (part.get_content_type() or "").lower()
            filename = decode_mime_text(part.get_filename() or "")

            if content_type.startswith("image/") or filename.lower().endswith(IMAGE_EXTS):
                payload = part.get_payload(decode=True)
                if payload:
                    fname = filename or f"leaf_{len(images) + 1}.jpg"
                    ctype = content_type if content_type.startswith("image/") else "image/jpeg"
                    images.append((fname, payload, ctype))
            elif content_type == "text/plain" and "attachment" not in disposition:
                payload = part.get_payload(decode=True)
                if payload:
                    charset = part.get_content_charset() or "utf-8"
                    body_parts.append(payload.decode(charset, errors="replace"))
    else:
        payload = msg.get_payload(decode=True)
        if payload:
            charset = msg.get_content_charset() or "utf-8"
            body_parts.append(payload.decode(charset, errors="replace"))

    return "\n".join(body_parts).strip(), images


def format_vision_reply(data: dict) -> str:
    crop_en = data.get("crop_detected", {}).get("en", "Crop")
    crop_hi = data.get("crop_detected", {}).get("hi", "फसल")
    status = data.get("status", "inconclusive")
    preds = data.get("predictions", [])
    advice = data.get("advice", [])
    followup = data.get("followup_question", {})
    helpline = data.get("helpline", "1800-180-1551")

    lines = [
        "Namaste! Here is your Krishti Crop Health Report:",
        "नमस्ते! यहाँ आपकी कृष्टि (Krishti) फसल स्वास्थ्य रिपोर्ट है:",
        "",
        f"Crop / फसल: {crop_en} ({crop_hi})",
        f"Photos Analyzed / जाँची गई फोटो: {data.get('photo_count', 1)}",
    ]

    if status != "confident":
        lines.append(
            "Status / स्थिति: INCONCLUSIVE (Low confidence — please confirm before spraying / "
            "पहचान पक्की नहीं है — छिड़काव से पहले पुष्टि करें)"
        )

    lines.append("\nProbable Findings / संभावित रोग:")
    for p in preds[:3]:
        lines.append(f"- {p['name_en']} / {p['name_hi']}: {p['confidence']}%")

    lines.append("\nRecommended Care / सुझाव एवं उपाय:")
    for i, item in enumerate(advice, start=1):
        lines.append(f"{i}. {item['title_en']}: {item['detail_en']}")
        lines.append(f"   {item['title_hi']}: {item['detail_hi']}")

    if followup:
        lines.append(
            f"\nFollow-up / अगला प्रश्न: {followup.get('question_en', '')} "
            f"({followup.get('question_hi', '')})"
        )

    lines.append(f"\nKisan Call Centre Helpline / किसान कॉल सेंटर: {helpline}")
    return "\n".join(lines)


def get_advisory_reply(sender_email: str, subject: str, body: str, images: list) -> str:
    if images:
        multipart_files = [
            ("files", (fname, raw_bytes, ctype)) for fname, raw_bytes, ctype in images
        ]
        res = requests.post(
            f"{API_BASE_URL}/api/predict",
            files=multipart_files,
            timeout=30,
        )
        res.raise_for_status()
        return format_vision_reply(res.json())

    # Text-only email fallback -> call POST /predict chatbot endpoint
    combined_text = f"{subject}. {body}".strip(". ")[:950]
    if not combined_text:
        return (
            "Please attach a clear photo of the affected crop leaf or describe the symptoms.\n"
            "कृपया प्रभावित पत्ती की साफ फोटो भेजें या लक्षण लिखें। (Helpline: 1800-180-1551)"
        )

    res = requests.post(
        f"{API_BASE_URL}/predict",
        json={"user_id": sender_email, "message": combined_text, "history": []},
        timeout=30,
    )
    res.raise_for_status()
    return res.json().get("reply", "Unable to generate advice right now. Call 1800-180-1551.")


def send_reply(to_addr: str, orig_subject: str, message_id: str, reply_text: str) -> None:
    reply = EmailMessage()
    reply["From"] = GMAIL_USER
    reply["To"] = to_addr
    reply["Subject"] = orig_subject if orig_subject.lower().startswith("re:") else f"Re: {orig_subject or 'Krishti Crop Advisory'}"
    if message_id:
        reply["In-Reply-To"] = message_id
        reply["References"] = message_id
    reply.set_content(reply_text)

    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT) as smtp:
        smtp.login(GMAIL_USER, GMAIL_APP_PASSWORD)
        smtp.send_message(reply)


def process_unread_emails() -> None:
    with imaplib.IMAP4_SSL(IMAP_HOST) as imap:
        imap.login(GMAIL_USER, GMAIL_APP_PASSWORD)
        imap.select("INBOX")

        status, data = imap.search(None, "UNSEEN")
        if status != "OK" or not data[0]:
            return

        for msg_num in data[0].split():
            _, msg_data = imap.fetch(msg_num, "(RFC822)")
            raw_email = msg_data[0][1]
            msg = email.message_from_bytes(raw_email)

            _, sender_email = parseaddr(msg.get("From", ""))
            subject = decode_mime_text(msg.get("Subject", ""))
            message_id = msg.get("Message-ID", "")

            # Prevent self-reply loops and ignore automated mailer-daemon bounces
            if (
                not sender_email
                or sender_email.lower() == GMAIL_USER.lower()
                or "mailer-daemon" in sender_email.lower()
                or "noreply" in sender_email.lower()
            ):
                imap.store(msg_num, "+FLAGS", "\\Seen")
                continue

            print(f"[Bot] Processing email from {sender_email} | Subject: {subject}")
            body, images = extract_email_parts(msg)

            try:
                reply_text = get_advisory_reply(sender_email, subject, body, images)
            except Exception as exc:
                print(f"[Bot] API error: {type(exc).__name__}: {exc}")
                reply_text = (
                    "Sorry, Krishti could not analyze your request right now. "
                    "Please try again shortly or call Kisan Call Centre: 1800-180-1551."
                )

            send_reply(sender_email, subject, message_id, reply_text)
            imap.store(msg_num, "+FLAGS", "\\Seen")
            print(f"[Bot] Replied to {sender_email} (images={len(images)})")


def main():
    if not GMAIL_APP_PASSWORD:
        raise SystemExit("Set GMAIL_APP_PASSWORD environment variable before starting email_bot.py")

    print(f"[Bot] Watching {GMAIL_USER} every {POLL_INTERVAL}s -> API: {API_BASE_URL}")
    while True:
        try:
            process_unread_emails()
        except Exception as exc:
            print(f"[Bot] Poll error: {type(exc).__name__}: {exc}")
        time.sleep(POLL_INTERVAL)


if __name__ == "__main__":
    main()