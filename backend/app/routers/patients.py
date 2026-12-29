from datetime import date
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from app.schemas import DailyReportCreate, PatientCreate, PrescriptionCreate
from app.services.pdf_service import generate_patient_medical_pdf
from app.store import store

router = APIRouter(prefix="/api/patients", tags=["Patients, Reports & Prescriptions"])


def _classify_severity(symptoms: dict) -> tuple[str, str]:
    fever = symptoms.get("fever") or 98.4
    pain = symptoms.get("pain_level") or 0
    bp = str(symptoms.get("bp") or "")
    sugar = symptoms.get("sugar_mgdl") or 0
    notes = str(symptoms.get("notes") or "")
    taken = symptoms.get("medication_taken", True)

    systolic = 0
    if "/" in bp:
        try:
            systolic = int(bp.split("/")[0].strip())
        except ValueError:
            systolic = 0

    if fever >= 101.5 or pain >= 8 or systolic >= 160 or sugar >= 300 or "chest" in notes.lower():
        return (
            "urgent",
            f"Urgent clinical flag detected (Temp: {fever}°F, Pain: {pain}/10{f', BP: {bp}' if bp else ''}). Recommend same-day physician reassessment.",
        )
    if fever >= 100.0 or pain >= 5 or systolic >= 140 or sugar >= 190 or not taken:
        return (
            "attention",
            f"Moderate symptoms or adherence gap noted (Medication taken: {'Yes' if taken else 'No'}). Monitor closely over next 24 hours.",
        )
    return (
        "normal",
        "Patient reports stable recovery metrics with good adherence. Continue prescribed medication course.",
    )


@router.get("")
def list_patients(clinic_id: str | None = None, doctor_id: str | None = None):
    patients = store.patients
    if clinic_id:
        patients = [p for p in patients if p["clinic_id"] == clinic_id]
    if doctor_id:
        patients = [p for p in patients if p["assigned_doctor_id"] == doctor_id]

    enriched = []
    for p in patients:
        doc = store.get_doctor(p["assigned_doctor_id"])
        clinic = store.get_clinic(p["clinic_id"])
        reports = sorted(
            [r for r in store.daily_medical_reports if r["patient_id"] == p["id"]],
            key=lambda x: x["report_date"],
            reverse=True,
        )
        rxs = sorted(
            [r for r in store.prescriptions if r["patient_id"] == p["id"]],
            key=lambda x: x["start_date"],
            reverse=True,
        )
        enriched.append(
            {
                **p,
                "doctor_name": doc["name"] if doc else "",
                "clinic_name": clinic["name"] if clinic else "",
                "latest_report": reports[0] if reports else None,
                "report_count": len(reports),
                "prescription_count": len(rxs),
            }
        )
    return enriched


@router.post("", status_code=201)
def create_patient(payload: PatientCreate):
    if not store.get_doctor(payload.assigned_doctor_id):
        raise HTTPException(status_code=404, detail="Assigned doctor not found")
    new_patient = {
        "id": store.create_id("pat"),
        "uhid": f"AR-2026-{160 + len(store.patients):04d}",
        **payload.model_dump(),
        "created_at": date.today().isoformat(),
    }
    store.add_patient(new_patient)
    return new_patient


@router.get("/reports")
def list_daily_reports(patient_id: str | None = None, doctor_id: str | None = None):
    reports = store.daily_medical_reports
    if patient_id:
        reports = [r for r in reports if r["patient_id"] == patient_id]
    if doctor_id:
        reports = [r for r in reports if r["doctor_id"] == doctor_id]

    return [
        {
            **r,
            "patient_name": (store.get_patient(r["patient_id"]) or {}).get("name", ""),
            "doctor_name": (store.get_doctor(r["doctor_id"]) or {}).get("name", ""),
        }
        for r in sorted(reports, key=lambda x: x["report_date"], reverse=True)
    ]


@router.post("/reports", status_code=201)
def create_daily_report(payload: DailyReportCreate):
    if not store.get_patient(payload.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    if not store.get_doctor(payload.doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")

    symptoms_dict = payload.symptoms.model_dump()
    severity, summary = _classify_severity(symptoms_dict)
    report = {
        "id": store.create_id("rep"),
        "patient_id": payload.patient_id,
        "doctor_id": payload.doctor_id,
        "report_date": payload.report_date or date.today().isoformat(),
        "symptoms_json": symptoms_dict,
        "severity": severity,
        "ai_summary": summary,
        "source": "patient_portal",
    }
    store.add_daily_report(report)
    return {
        **report,
        "patient_name": (store.get_patient(report["patient_id"]) or {}).get("name", ""),
        "doctor_name": (store.get_doctor(report["doctor_id"]) or {}).get("name", ""),
    }


@router.get("/prescriptions")
def list_prescriptions(patient_id: str | None = None, doctor_id: str | None = None):
    rxs = store.prescriptions
    if patient_id:
        rxs = [r for r in rxs if r["patient_id"] == patient_id]
    if doctor_id:
        rxs = [r for r in rxs if r["doctor_id"] == doctor_id]

    return [
        {
            **rx,
            "patient_name": (store.get_patient(rx["patient_id"]) or {}).get("name", ""),
            "doctor_name": (store.get_doctor(rx["doctor_id"]) or {}).get("name", ""),
        }
        for rx in sorted(rxs, key=lambda x: x["start_date"], reverse=True)
    ]


@router.post("/prescriptions", status_code=201)
def create_prescription(payload: PrescriptionCreate):
    if not store.get_patient(payload.patient_id):
        raise HTTPException(status_code=404, detail="Patient not found")
    if not store.get_doctor(payload.doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")

    meds = [m.model_dump() for m in payload.medicines]
    hindi_text = payload.hindi_explanation or " ".join(
        f"{m['name']}: {m['dosage']} ({m['timing']})." for m in meds
    )
    new_rx = {
        "id": store.create_id("rx"),
        "patient_id": payload.patient_id,
        "doctor_id": payload.doctor_id,
        "diagnosis": payload.diagnosis,
        "image_url": payload.image_url,
        "medicines": meds,
        "hindi_explanation": hindi_text,
        "start_date": payload.start_date or date.today().isoformat(),
        "duration_days": payload.duration_days,
        "reminder_sent": False,
        "reminder_sent_at": None,
        "patient_reply": None,
        "follow_up_requested": False,
    }
    store.add_prescription(new_rx)
    return new_rx


@router.get("/{patient_id}/report-pdf")
def download_smart_medical_pdf(patient_id: str):
    pdf_bytes = generate_patient_medical_pdf(patient_id)
    if not pdf_bytes:
        raise HTTPException(status_code=404, detail="Patient not found")
    patient = store.get_patient(patient_id)
    filename = f"ArogyaAI-Report-{patient['uhid']}.pdf"
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
