"""
Automated Day-4 WhatsApp Reminder Scheduler powered by APScheduler.
Runs daily at the configured hour/minute (default 09:00 AM) to scan active
prescriptions matching Day-4 criteria and prepare/dispatch reminders.
"""

from __future__ import annotations

import logging
from datetime import datetime
from typing import Any

from apscheduler.schedulers.background import BackgroundScheduler

from app.config import settings
from app.services.reminder_service import scan_day4_reminders

logger = logging.getLogger("arogya_ai.scheduler")


class ReminderScheduler:
    def __init__(self) -> None:
        self.scheduler: BackgroundScheduler | None = None
        self.running: bool = False
        self.last_run_at: str | None = None
        self.last_run_summary: dict[str, Any] | None = None

    def run_daily_job(self) -> dict[str, Any]:
        scan = scan_day4_reminders()
        summary = {
            "run_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
            "active_prescriptions": scan["total_active_prescriptions"],
            "due_today": scan["due_today_count"],
            "already_sent": scan["sent_count"],
            "whatsapp_provider": settings.WHATSAPP_PROVIDER,
        }
        self.last_run_at = summary["run_at"]
        self.last_run_summary = summary
        logger.info("Day-4 reminder scan completed: %s", summary)
        return summary

    def start(self) -> None:
        if self.running:
            return
        try:
            scheduler = BackgroundScheduler()
            scheduler.add_job(
                self.run_daily_job,
                trigger="cron",
                hour=settings.SCHEDULER_DAILY_HOUR,
                minute=settings.SCHEDULER_DAILY_MINUTE,
                id="day4_whatsapp_scan",
                replace_existing=True,
            )
            scheduler.start()
            self.scheduler = scheduler
            self.running = True
            logger.info(
                "APScheduler started: daily Day-4 scan at %02d:%02d",
                settings.SCHEDULER_DAILY_HOUR,
                settings.SCHEDULER_DAILY_MINUTE,
            )
        except Exception as exc:
            logger.warning("Could not start APScheduler: %s", exc)
            self.running = False

    def stop(self) -> None:
        if self.scheduler is not None:
            try:
                self.scheduler.shutdown(wait=False)
            except Exception:
                pass
        self.scheduler = None
        self.running = False

    def get_status(self) -> dict[str, Any]:
        next_run = None
        if self.scheduler is not None:
            job = self.scheduler.get_job("day4_whatsapp_scan")
            if job and job.next_run_time:
                next_run = job.next_run_time.strftime("%Y-%m-%d %H:%M:%S %Z")
        return {
            "running": self.running,
            "schedule_time": f"{settings.SCHEDULER_DAILY_HOUR:02d}:{settings.SCHEDULER_DAILY_MINUTE:02d}",
            "next_run_at": next_run,
            "last_run_at": self.last_run_at,
            "last_run_summary": self.last_run_summary,
            "whatsapp_provider": settings.WHATSAPP_PROVIDER,
        }


reminder_scheduler = ReminderScheduler()
