from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.config import settings
from app.schemas import (
    ChatMessageRequest,
    DiseaseSuggestionRequest,
    DoctorSummaryRequest,
    MedicineCheckRequest,
)
from app.services.gemini_service import (
    check_medicine_compliance,
    explain_prescription_image,
    generate_doctor_daily_summary,
    handle_agent_chat,
    suggest_disease_and_doctor,
)
from app.store import store

router = APIRouter(prefix="/api/ai", tags=["Dual-Agent AI (Gemini)"])


@router.get("/medicines")
def list_indian_medicines_ref():
    return store.indian_medicines_ref


@router.post("/doctor/summary")
def doctor_daily_summary(payload: DoctorSummaryRequest):
    return generate_doctor_daily_summary(payload.doctor_id)


@router.post("/doctor/medicine-check")
def doctor_medicine_check(payload: MedicineCheckRequest):
    return check_medicine_compliance(payload.query)


@router.post("/doctor/prescription-explain")
async def doctor_prescription_explain(
    file: UploadFile | None = File(default=None),
    manual_text: str = Form(default=""),
):
    image_bytes = None
    mime_type = "image/jpeg"
    filename = "manual-entry.txt"
    image_url = None

    if file is not None:
        image_bytes = await file.read()
        mime_type = file.content_type or "image/jpeg"
        filename = file.filename or "prescription.jpg"
        # Persist uploaded prescription image for preview & record keeping
        if image_bytes:
            upload_dir = Path(settings.UPLOAD_DIR)
            upload_dir.mkdir(parents=True, exist_ok=True)
            ext = Path(filename).suffix.lower() or ".jpg"
            if ext not in (".jpg", ".jpeg", ".png", ".webp"):
                ext = ".jpg"
            saved_name = f"rx-{uuid4().hex[:10]}{ext}"
            (upload_dir / saved_name).write_bytes(image_bytes)
            image_url = f"/uploads/{saved_name}"

    result = explain_prescription_image(
        image_bytes=image_bytes,
        mime_type=mime_type,
        filename=filename,
        manual_text=manual_text,
    )
    if image_url:
        result["image_url"] = image_url
    return result


class HindiTTSRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=1200)


@router.post("/tts-hindi")
def generate_hindi_tts(payload: HindiTTSRequest):
    """Generates Hindi MP3 audio on the server using gTTS."""
    try:
        from gtts import gTTS

        buf = BytesIO()
        tts = gTTS(text=payload.text.strip(), lang="hi", slow=False)
        tts.write_to_fp(buf)
        buf.seek(0)
        return Response(
            content=buf.read(),
            media_type="audio/mpeg",
            headers={"Content-Disposition": 'inline; filename="arogya-hindi.mp3"'},
        )
    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail=f"Server Hindi TTS unavailable (offline or blocked): {exc}",
        )


@router.post("/global/disease-suggestion")
def global_disease_suggestion(payload: DiseaseSuggestionRequest):
    return suggest_disease_and_doctor(payload.symptoms_text, payload.clinic_id)


@router.get("/global/finance-overview")
def global_finance_overview():
    total_earned = sum(p["total_earned"] for p in store.doctor_payments)
    total_paid = sum(p["amount_paid"] for p in store.doctor_payments)
    total_pending = sum(p["pending_amount"] for p in store.doctor_payments)
    active_doctors = sum(1 for d in store.doctors if d["status"] == "active")
    return {
        "clinics_count": len(store.clinics),
        "sections_count": len(store.clinic_sections),
        "active_doctors": active_doctors,
        "total_doctors": len(store.doctors),
        "total_patients": len(store.patients),
        "total_revenue": total_earned,
        "completed_payouts": total_paid,
        "pending_payouts": total_pending,
        "urgent_reports_count": sum(1 for r in store.daily_medical_reports if r["severity"] == "urgent"),
    }


@router.post("/chat")
def dual_agent_chat(payload: ChatMessageRequest):
    return handle_agent_chat(
        agent=payload.agent,
        message=payload.message,
        doctor_id=payload.doctor_id,
        patient_id=payload.patient_id,
    )
