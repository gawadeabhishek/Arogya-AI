from datetime import date
from fastapi import APIRouter, HTTPException
from app.schemas import ClinicCreate, ClinicSectionCreate
from app.store import store

router = APIRouter(prefix="/api/clinics", tags=["Clinics & Sections"])


@router.get("")
def list_clinics():
    enriched = []
    for c in store.clinics:
        sections = [s for s in store.clinic_sections if s["clinic_id"] == c["id"]]
        doctors = [d for d in store.doctors if d["clinic_id"] == c["id"]]
        patients = [p for p in store.patients if p["clinic_id"] == c["id"]]
        enriched.append(
            {
                **c,
                "section_count": len(sections),
                "doctor_count": len(doctors),
                "patient_count": len(patients),
                "sections": sections,
            }
        )
    return enriched


@router.post("", status_code=201)
def create_clinic(payload: ClinicCreate):
    new_clinic = {
        "id": store.create_id("cln"),
        **payload.model_dump(),
        "created_at": date.today().isoformat(),
    }
    store.add_clinic(new_clinic)
    return new_clinic


@router.get("/sections")
def list_sections(clinic_id: str | None = None):
    items = store.clinic_sections
    if clinic_id:
        items = [s for s in items if s["clinic_id"] == clinic_id]
    return [
        {
            **s,
            "clinic_name": (store.get_clinic(s["clinic_id"]) or {}).get("name", ""),
            "doctor_count": sum(1 for d in store.doctors if d["section_id"] == s["id"]),
        }
        for s in items
    ]


@router.post("/sections", status_code=201)
def create_section(payload: ClinicSectionCreate):
    if not store.get_clinic(payload.clinic_id):
        raise HTTPException(status_code=404, detail="Clinic not found")
    section = {
        "id": store.create_id("sec"),
        **payload.model_dump(),
    }
    store.add_section(section)
    return section
