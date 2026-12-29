from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.services.auth_service import (
    create_access_token,
    get_current_user,
    hash_password,
    sanitize_user,
    verify_password,
)
from app.store import store

router = APIRouter(prefix="/api/auth", tags=["Authentication & RBAC"])


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3)
    password: str = Field(..., min_length=4)


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    email: str = Field(..., min_length=5)
    password: str = Field(..., min_length=6)
    phone: str = "+91 "
    role: Literal["patient", "doctor", "admin"] = "patient"
    age: int = Field(30, ge=0, le=120)
    gender: Literal["Male", "Female", "Other"] = "Male"


@router.post("/login")
def login(payload: LoginRequest):
    email = payload.email.strip().lower()
    user = store.get_user_by_email(email)
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    token = create_access_token(user)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": sanitize_user(user),
    }


@router.post("/register", status_code=201)
def register(payload: RegisterRequest):
    email = payload.email.strip().lower()
    if store.get_user_by_email(email):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    linked_patient_id = None
    linked_clinic_id = store.clinics[0]["id"] if store.clinics else None
    linked_doctor_id = None

    if payload.role == "patient":
        default_doc = store.doctors[0] if store.doctors else None
        patient_doc = {
            "id": store.create_id("pat"),
            "uhid": f"AR-2026-{200 + len(store.patients):04d}",
            "name": payload.name.strip(),
            "age": payload.age,
            "gender": payload.gender,
            "phone_whatsapp": payload.phone.strip() or "+91 ",
            "assigned_doctor_id": default_doc["id"] if default_doc else "doc-01",
            "clinic_id": default_doc["clinic_id"] if default_doc else (linked_clinic_id or "cln-01"),
            "blood_group": "O+",
            "primary_condition": "General Consultation",
            "created_at": date.today().isoformat(),
        }
        store.add_patient(patient_doc)
        linked_patient_id = patient_doc["id"]
        linked_clinic_id = patient_doc["clinic_id"]

    new_user = {
        "id": store.create_id("usr"),
        "name": payload.name.strip(),
        "email": email,
        "password_hash": hash_password(payload.password),
        "role": payload.role,
        "phone": payload.phone.strip(),
        "doctor_id": linked_doctor_id,
        "patient_id": linked_patient_id,
        "clinic_id": linked_clinic_id,
        "created_at": date.today().isoformat(),
    }
    store.add_user(new_user)
    token = create_access_token(new_user)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": sanitize_user(new_user),
    }


@router.get("/me")
def me(current_user: dict = Depends(get_current_user)):
    user = store.get_user_by_email(current_user.get("email", ""))
    if user:
        return sanitize_user(user)
    return current_user
