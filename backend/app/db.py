"""
MongoDB connection manager for ArogyaAI.
Supports both local MongoDB (mongodb://localhost:27017) and MongoDB Atlas
(mongodb+srv://...). Gracefully falls back to in-memory mode if MongoDB
is not reachable, and reports the live status through /api/health.
"""

from __future__ import annotations

import logging
from typing import Any

from pymongo import ASCENDING, MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError

from app.config import settings

logger = logging.getLogger("arogya_ai.db")

COLLECTION_NAMES = [
    "users",
    "clinics",
    "clinic_sections",
    "doctors",
    "doctor_payments",
    "patients",
    "daily_medical_reports",
    "prescriptions",
    "indian_medicines_ref",
]


class MongoManager:
    def __init__(self) -> None:
        self.client: MongoClient | None = None
        self.db: Database | None = None
        self.connected: bool = False
        self.last_error: str | None = None

    def connect(self) -> bool:
        if not settings.MONGODB_URI:
            self.last_error = "MONGODB_URI is empty."
            self.connected = False
            return False

        try:
            client = MongoClient(
                settings.MONGODB_URI,
                serverSelectionTimeoutMS=2500,
                connectTimeoutMS=2500,
            )
            # Ping to verify connection immediately
            client.admin.command("ping")
            self.client = client
            self.db = client[settings.MONGODB_DB_NAME]
            self.connected = True
            self.last_error = None
            self.ensure_indexes()
            logger.info("Connected to MongoDB database '%s'", settings.MONGODB_DB_NAME)
            return True
        except PyMongoError as exc:
            self.client = None
            self.db = None
            self.connected = False
            self.last_error = str(exc)
            logger.warning(
                "MongoDB unavailable (%s). Continuing in in-memory fallback mode.",
                exc,
            )
            return False

    def ensure_indexes(self) -> None:
        if self.db is None:
            return
        for name in COLLECTION_NAMES:
            self.db[name].create_index([("id", ASCENDING)], unique=True)

        self.db["users"].create_index([("email", ASCENDING)], unique=True)
        self.db["clinic_sections"].create_index([("clinic_id", ASCENDING)])
        self.db["doctors"].create_index([("clinic_id", ASCENDING), ("section_id", ASCENDING)])
        self.db["doctor_payments"].create_index([("doctor_id", ASCENDING)], unique=True)
        self.db["patients"].create_index([("clinic_id", ASCENDING), ("assigned_doctor_id", ASCENDING)])
        self.db["daily_medical_reports"].create_index([("patient_id", ASCENDING), ("report_date", ASCENDING)])
        self.db["daily_medical_reports"].create_index([("doctor_id", ASCENDING)])
        self.db["prescriptions"].create_index([("patient_id", ASCENDING), ("start_date", ASCENDING)])
        self.db["indian_medicines_ref"].create_index([("brand_name", ASCENDING)])

    def close(self) -> None:
        if self.client is not None:
            self.client.close()
        self.client = None
        self.db = None
        self.connected = False

    def collection(self, name: str):
        if self.db is None:
            return None
        return self.db[name]

    def get_status(self) -> dict[str, Any]:
        counts: dict[str, int] = {}
        if self.connected and self.db is not None:
            try:
                for name in COLLECTION_NAMES:
                    counts[name] = self.db[name].count_documents({})
            except PyMongoError as exc:
                self.connected = False
                self.last_error = str(exc)

        return {
            "connected": self.connected,
            "database": settings.MONGODB_DB_NAME if self.connected else None,
            "uri_configured": bool(settings.MONGODB_URI),
            "storage_mode": "mongodb" if self.connected else "in_memory_fallback",
            "collections": counts,
            "error": None if self.connected else self.last_error,
        }


mongo = MongoManager()
