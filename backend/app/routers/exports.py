from datetime import date
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response

from app.services.export_service import (
    export_patient_csv,
    export_patients_csv,
    export_patients_pdf,
    export_payments_csv,
    export_payments_pdf,
    export_reminders_csv,
    export_reminders_pdf,
    export_reports_csv,
    export_reports_pdf,
)
from app.services.pdf_service import generate_patient_medical_pdf
from app.store import store

router = APIRouter(prefix="/api/exports", tags=["Data Exports (PDF & CSV)"])

CSV_MEDIA = "text/csv; charset=utf-8"
PDF_MEDIA = "application/pdf"


def _download_response(content: bytes, media_type: str, filename: str) -> Response:
    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


# Single patient report (PDF & CSV separately)
@router.get("/patients/{patient_id}/pdf")
def patient_report_pdf(patient_id: str):
    pdf = generate_patient_medical_pdf(patient_id)
    if not pdf:
        raise HTTPException(status_code=404, detail="Patient not found")
    p = store.get_patient(patient_id)
    return _download_response(pdf, PDF_MEDIA, f"ArogyaAI-Patient-{p['uhid']}.pdf")


@router.get("/patients/{patient_id}/csv")
def patient_report_csv(patient_id: str):
    data = export_patient_csv(patient_id)
    if not data:
        raise HTTPException(status_code=404, detail="Patient not found")
    p = store.get_patient(patient_id)
    return _download_response(data, CSV_MEDIA, f"ArogyaAI-Patient-{p['uhid']}.csv")


# Patients directory
@router.get("/patients/pdf")
def patients_directory_pdf():
    return _download_response(export_patients_pdf(), PDF_MEDIA, f"ArogyaAI-Patients-{date.today().isoformat()}.pdf")


@router.get("/patients/csv")
def patients_directory_csv():
    return _download_response(export_patients_csv(), CSV_MEDIA, f"ArogyaAI-Patients-{date.today().isoformat()}.csv")


# Payments & settlements
@router.get("/payments/pdf")
def payments_ledger_pdf():
    return _download_response(export_payments_pdf(), PDF_MEDIA, f"ArogyaAI-Payments-{date.today().isoformat()}.pdf")


@router.get("/payments/csv")
def payments_ledger_csv():
    return _download_response(export_payments_csv(), CSV_MEDIA, f"ArogyaAI-Payments-{date.today().isoformat()}.csv")


# Daily medical reports
@router.get("/reports/pdf")
def daily_reports_pdf(doctor_id: str | None = None):
    return _download_response(export_reports_pdf(doctor_id), PDF_MEDIA, f"ArogyaAI-Daily-Reports-{date.today().isoformat()}.pdf")


@router.get("/reports/csv")
def daily_reports_csv(doctor_id: str | None = None):
    return _download_response(export_reports_csv(doctor_id), CSV_MEDIA, f"ArogyaAI-Daily-Reports-{date.today().isoformat()}.csv")


# Day-4 WhatsApp reminders
@router.get("/reminders/pdf")
def reminders_queue_pdf():
    return _download_response(export_reminders_pdf(), PDF_MEDIA, f"ArogyaAI-Day4-Reminders-{date.today().isoformat()}.pdf")


@router.get("/reminders/csv")
def reminders_queue_csv():
    return _download_response(export_reminders_csv(), CSV_MEDIA, f"ArogyaAI-Day4-Reminders-{date.today().isoformat()}.csv")
