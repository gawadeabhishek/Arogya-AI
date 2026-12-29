from fastapi import APIRouter, HTTPException
from app.schemas import DoctorCreate
from app.services.gemini_service import generate_doctor_daily_summary
from app.store import store

router = APIRouter(prefix="/api/doctors", tags=["Doctors"])


@router.get("")
def list_doctors(clinic_id: str | None = None, section_id: str | None = None):
    doctors = store.doctors
    if clinic_id:
        doctors = [d for d in doctors if d["clinic_id"] == clinic_id]
    if section_id:
        doctors = [d for d in doctors if d["section_id"] == section_id]

    result = []
    for d in doctors:
        clinic = store.get_clinic(d["clinic_id"])
        section = store.get_section(d["section_id"])
        payment = store.get_payment_for_doctor(d["id"])
        assigned_patients = [p for p in store.patients if p["assigned_doctor_id"] == d["id"]]
        urgent_reports = [
            r for r in store.daily_medical_reports if r["doctor_id"] == d["id"] and r["severity"] == "urgent"
        ]
        result.append(
            {
                **d,
                "clinic_name": clinic["name"] if clinic else "",
                "section_name": section["section_name"] if section else "",
                "patient_count": len(assigned_patients),
                "urgent_count": len(urgent_reports),
                "pending_payout": payment["pending_amount"] if payment else 0,
            }
        )
    return result


@router.post("", status_code=201)
def create_doctor(payload: DoctorCreate):
    if not store.get_clinic(payload.clinic_id):
        raise HTTPException(status_code=404, detail="Clinic not found")
    if not store.get_section(payload.section_id):
        raise HTTPException(status_code=404, detail="Clinic section not found")

    doc_id = store.create_id("doc")
    new_doc = {
        "id": doc_id,
        **payload.model_dump(),
        "reg_no": f"NMC-{len(store.doctors) + 1024}",
    }
    store.add_doctor(new_doc)

    # Initialize linked payment ledger row
    store.add_payment(
        {
            "id": store.create_id("pay"),
            "doctor_id": doc_id,
            "total_earned": 0,
            "amount_paid": 0,
            "pending_amount": 0,
            "status": "settled",
            "last_settlement_date": None,
            "transactions": [],
        }
    )
    return new_doc


@router.get("/{doctor_id}/patients")
def get_doctor_patients(doctor_id: str):
    if not store.get_doctor(doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")
    patients = [p for p in store.patients if p["assigned_doctor_id"] == doctor_id]
    enriched = []
    for p in patients:
        reports = sorted(
            [r for r in store.daily_medical_reports if r["patient_id"] == p["id"]],
            key=lambda x: x["report_date"],
            reverse=True,
        )
        rxs = [r for r in store.prescriptions if r["patient_id"] == p["id"]]
        enriched.append(
            {
                **p,
                "latest_report": reports[0] if reports else None,
                "report_count": len(reports),
                "prescription_count": len(rxs),
            }
        )
    return enriched


@router.get("/{doctor_id}/daily-summary")
def get_doctor_daily_summary(doctor_id: str):
    if not store.get_doctor(doctor_id):
        raise HTTPException(status_code=404, detail="Doctor not found")
    return generate_doctor_daily_summary(doctor_id)
