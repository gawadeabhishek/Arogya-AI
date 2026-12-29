from fastapi import APIRouter, HTTPException
from app.schemas import ReminderReplyRequest
from app.services.reminder_service import (
    log_patient_reply,
    scan_day4_reminders,
    trigger_reminder,
)
from app.services.scheduler_service import reminder_scheduler

router = APIRouter(prefix="/api/reminders", tags=["Day-4 WhatsApp Reminders"])


@router.get("/scheduler-status")
def get_scheduler_status():
    return reminder_scheduler.get_status()


@router.post("/run-now")
def run_scheduler_now():
    return reminder_scheduler.run_daily_job()


@router.get("/scan")
def get_reminder_scan():
    return scan_day4_reminders()


@router.post("/{rx_id}/trigger")
def send_day4_reminder(rx_id: str):
    result = trigger_reminder(rx_id)
    if not result:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return result


@router.post("/{rx_id}/reply")
def record_patient_reply(rx_id: str, payload: ReminderReplyRequest):
    result = log_patient_reply(rx_id, payload.reply_text, payload.follow_up_requested)
    if not result:
        raise HTTPException(status_code=404, detail="Prescription not found")
    return result
