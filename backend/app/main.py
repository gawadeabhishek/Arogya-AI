from contextlib import asynccontextmanager
from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import settings
from app.db import mongo
from app.routers import ai_agents, auth, clinics, doctors, exports, patients, payments, reminders
from app.services.reminder_service import scan_day4_reminders
from app.services.scheduler_service import reminder_scheduler
from app.store import store


@asynccontextmanager
async def lifespan(app: FastAPI):
    Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
    store.init_storage()
    reminder_scheduler.start()
    try:
        yield
    finally:
        reminder_scheduler.stop()
        mongo.close()


app = FastAPI(
    title="ArogyaAI — Smart Clinic & Dual-Agent Healthcare API",
    description=(
        "FastAPI backend for ArogyaAI with JWT RBAC auth (Admin/Doctor/Patient), MongoDB persistence, "
        "separate PDF & CSV exports, APScheduler Day-4 WhatsApp reminder cron job, gTTS Hindi audio, "
        "and Dual-Agent Gemini AI workflows."
    ),
    version=settings.VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Path(settings.UPLOAD_DIR).mkdir(parents=True, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

app.include_router(auth.router)
app.include_router(clinics.router)
app.include_router(doctors.router)
app.include_router(patients.router)
app.include_router(payments.router)
app.include_router(ai_agents.router)
app.include_router(reminders.router)
app.include_router(exports.router)


@app.get("/api/health", tags=["System"])
def health_check():
    db_status = mongo.get_status()
    return {
        "status": "ok",
        "service": settings.PROJECT_NAME,
        "version": settings.VERSION,
        "storage_mode": db_status["storage_mode"],
        "database": db_status,
        "scheduler": reminder_scheduler.get_status(),
        "gemini_configured": settings.gemini_configured,
        "gemini_model": settings.GEMINI_MODEL,
    }


@app.get("/api/overview", tags=["Dashboard"])
def dashboard_overview():
    reminder_scan = scan_day4_reminders()
    total_earned = sum(p["total_earned"] for p in store.doctor_payments)
    total_paid = sum(p["amount_paid"] for p in store.doctor_payments)
    total_pending = sum(p["pending_amount"] for p in store.doctor_payments)

    urgent_reports = [
        {
            **r,
            "patient_name": (store.get_patient(r["patient_id"]) or {}).get("name", ""),
            "doctor_name": (store.get_doctor(r["doctor_id"]) or {}).get("name", ""),
        }
        for r in store.daily_medical_reports
        if r["severity"] in ("urgent", "attention")
    ]
    urgent_reports.sort(key=lambda x: (x["severity"] != "urgent", x["report_date"]))

    # Clinic department load for chart
    department_load = []
    seen_sections = {}
    for s in store.clinic_sections:
        name = s["section_name"]
        docs = [d["id"] for d in store.doctors if d["section_id"] == s["id"]]
        pts = sum(1 for p in store.patients if p["assigned_doctor_id"] in docs)
        seen_sections[name] = seen_sections.get(name, 0) + pts
    for name, count in seen_sections.items():
        department_load.append({"department": name, "patients": count})

    return {
        "kpis": {
            "clinics": len(store.clinics),
            "sections": len(store.clinic_sections),
            "doctors": len(store.doctors),
            "active_doctors": sum(1 for d in store.doctors if d["status"] == "active"),
            "patients": len(store.patients),
            "urgent_cases": sum(1 for r in store.daily_medical_reports if r["severity"] == "urgent"),
            "day4_due": reminder_scan["due_today_count"],
            "total_revenue": total_earned,
            "amount_paid": total_paid,
            "pending_payout": total_pending,
        },
        "urgent_queue": urgent_reports[:6],
        "day4_reminders_due": [i for i in reminder_scan["items"] if i["is_due_today"]][:5],
        "department_load": department_load,
        "gemini_configured": settings.gemini_configured,
    }
