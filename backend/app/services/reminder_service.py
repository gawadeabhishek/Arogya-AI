from __future__ import annotations

from datetime import date, datetime
from typing import Any
from app.store import store


def evaluate_prescription_course(rx: dict[str, Any]) -> dict[str, Any]:
    """
    Applies the blueprint rule:
    (today - start_date) == (duration_days - 1) -> Day 4 of a 5-day course.
    """
    start = date.fromisoformat(rx["start_date"])
    today = date.today()
    elapsed_days = max(0, (today - start).days)
    current_day = elapsed_days + 1
    duration = int(rx["duration_days"])
    trigger_day = max(1, duration - 1)
    is_due_today = current_day == trigger_day and duration >= 2
    days_remaining = max(0, duration - current_day)

    patient = store.get_patient(rx["patient_id"])
    doctor = store.get_doctor(rx["doctor_id"])
    latest_report = next(
        (
            r
            for r in sorted(
                store.daily_medical_reports,
                key=lambda x: x["report_date"],
                reverse=True,
            )
            if r["patient_id"] == rx["patient_id"]
        ),
        None,
    )

    patient_name = patient["name"] if patient else "Patient"
    patient_phone = patient["phone_whatsapp"] if patient else ""
    first_name = patient_name.split()[0]

    condition_hint = rx.get("diagnosis", "aapki takleef")
    question_map = {
        "gastritis": "Kya pet aur acidity ab theek hai?",
        "viral": "Kya bukhar aur khansi mein aaram hai?",
        "dermatitis": "Kya khujli aur lalpan kam hua hai?",
        "respiratory": "Kya bachhe ka bukhar aur sardi theek ho raha hai?",
    }
    context_question = "Kya ab tabiyat mein sudhar hai?"
    lower_diag = condition_hint.lower()
    for key, q in question_map.items():
        if key in lower_diag:
            context_question = q
            break

    whatsapp_message = (
        f"Namaste {first_name}, aapki {duration} din ki dawai ({condition_hint}) ka Day {min(current_day, duration)} hai. "
        f"{context_question} Dawai kal khatam hone wali hai — kya aap refill ya doctor follow-up book karna chahte hain?"
    )

    return {
        "prescription_id": rx["id"],
        "patient_id": rx["patient_id"],
        "patient_name": patient_name,
        "phone_whatsapp": patient_phone,
        "doctor_id": rx["doctor_id"],
        "doctor_name": doctor["name"] if doctor else "Assigned Doctor",
        "diagnosis": rx.get("diagnosis", "General"),
        "start_date": rx["start_date"],
        "duration_days": duration,
        "current_day": min(current_day, duration),
        "elapsed_days": elapsed_days,
        "trigger_day": trigger_day,
        "days_remaining": days_remaining,
        "is_due_today": is_due_today,
        "reminder_sent": bool(rx.get("reminder_sent", False)),
        "reminder_sent_at": rx.get("reminder_sent_at"),
        "patient_reply": rx.get("patient_reply"),
        "follow_up_requested": bool(rx.get("follow_up_requested", False)),
        "latest_report_severity": latest_report["severity"] if latest_report else "normal",
        "latest_report_summary": latest_report["ai_summary"] if latest_report else "No daily log recorded yet.",
        "whatsapp_message": whatsapp_message,
    }


def scan_day4_reminders() -> dict[str, Any]:
    items = [evaluate_prescription_course(rx) for rx in store.prescriptions]
    items.sort(key=lambda x: (not x["is_due_today"], x["reminder_sent"], -x["elapsed_days"]))

    due_count = sum(1 for i in items if i["is_due_today"] and not i["reminder_sent"])
    sent_count = sum(1 for i in items if i["reminder_sent"])
    followup_count = sum(1 for i in items if i["follow_up_requested"])

    return {
        "scan_date": date.today().isoformat(),
        "rule_formula": "(today - start_date) == (duration_days - 1)",
        "total_active_prescriptions": len(items),
        "due_today_count": due_count,
        "sent_count": sent_count,
        "follow_up_requested_count": followup_count,
        "items": items,
    }


def trigger_reminder(rx_id: str) -> dict[str, Any] | None:
    rx = store.get_prescription(rx_id)
    if not rx:
        return None
    rx["reminder_sent"] = True
    rx["reminder_sent_at"] = datetime.now().strftime("%Y-%m-%d %H:%M")
    store.update_prescription(rx)
    return evaluate_prescription_course(rx)


def log_patient_reply(rx_id: str, reply_text: str, follow_up_requested: bool) -> dict[str, Any] | None:
    rx = store.get_prescription(rx_id)
    if not rx:
        return None

    rx["reminder_sent"] = True
    if not rx.get("reminder_sent_at"):
        rx["reminder_sent_at"] = datetime.now().strftime("%Y-%m-%d %H:%M")
    rx["patient_reply"] = reply_text.strip()
    rx["follow_up_requested"] = follow_up_requested
    store.update_prescription(rx)

    lower = reply_text.lower()
    urgent_keywords = ["101", "102", "103", "chest", "breath", "saans", "blood", "chakkar", "severe", "worse", "badh"]
    severity = "attention" if (follow_up_requested or any(k in lower for k in urgent_keywords)) else "normal"
    if any(k in lower for k in ["chest", "saans", "102", "103", "severe", "blood"]):
        severity = "urgent"

    new_report = {
        "id": store.create_id("rep"),
        "patient_id": rx["patient_id"],
        "doctor_id": rx["doctor_id"],
        "report_date": date.today().isoformat(),
        "symptoms_json": {
            "fever": None,
            "pain_level": 5 if severity == "urgent" else 3 if severity == "attention" else 1,
            "cough": "khansi" in lower or "cough" in lower,
            "stomach_upset": "pet" in lower or "stomach" in lower or "acidity" in lower,
            "bp": None,
            "sugar_mgdl": None,
            "medication_taken": True,
            "notes": f"WhatsApp Day-4 reply: {reply_text.strip()}",
            "raw_symptoms": ["WhatsApp Day-4 check-in", "Follow-up requested" if follow_up_requested else "Recovery update"],
        },
        "severity": severity,
        "ai_summary": (
            f"Patient replied on Day-4 WhatsApp check-in: \"{reply_text.strip()}\". "
            + ("Doctor follow-up requested — prioritize slot confirmation." if follow_up_requested else "Continue monitoring remaining course.")
        ),
        "source": "whatsapp_day4",
    }
    store.add_daily_report(new_report)

    return {
        "reminder": evaluate_prescription_course(rx),
        "logged_report": new_report,
    }
