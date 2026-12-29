from __future__ import annotations

from datetime import date, datetime
from typing import Any, Literal, Optional
from pydantic import BaseModel, Field


# ---------- Clinics & Sections ----------

class ClinicBase(BaseModel):
    name: str = Field(..., min_length=2, max_length=120)
    address: str
    city: str
    registration_no: str
    phone: Optional[str] = None


class ClinicCreate(ClinicBase):
    pass


class Clinic(ClinicBase):
    id: str
    created_at: str


class ClinicSectionBase(BaseModel):
    clinic_id: str
    section_name: str = Field(..., min_length=2, max_length=80)
    description: Optional[str] = ""
    floor_wing: Optional[str] = "Ground Floor"


class ClinicSectionCreate(ClinicSectionBase):
    pass


class ClinicSection(ClinicSectionBase):
    id: str


# ---------- Doctors ----------

class DoctorBase(BaseModel):
    clinic_id: str
    section_id: str
    name: str
    specialization: str
    qualification: Optional[str] = "MBBS, MD"
    experience_years: int = 8
    consultation_fee: float = Field(..., ge=0)
    phone: Optional[str] = None
    email: Optional[str] = None
    availability: str = "Mon–Sat, 10:00 AM – 6:00 PM"
    status: Literal["active", "on_leave"] = "active"


class DoctorCreate(DoctorBase):
    pass


class Doctor(DoctorBase):
    id: str
    reg_no: str


# ---------- Payments ----------

class DoctorPayment(BaseModel):
    id: str
    doctor_id: str
    total_earned: float
    amount_paid: float
    pending_amount: float
    status: Literal["settled", "partial", "pending"]
    last_settlement_date: Optional[str] = None
    transactions: list[dict[str, Any]] = Field(default_factory=list)


class PaymentSettlementRequest(BaseModel):
    amount: float = Field(..., gt=0)
    reference: Optional[str] = None
    mode: Literal["NEFT", "UPI", "RTGS", "Bank Transfer"] = "NEFT"


# ---------- Patients ----------

class PatientBase(BaseModel):
    name: str
    age: int = Field(..., ge=0, le=120)
    gender: Literal["Male", "Female", "Other"] = "Male"
    phone_whatsapp: str
    assigned_doctor_id: str
    clinic_id: str
    blood_group: Optional[str] = "O+"
    primary_condition: Optional[str] = "General Consultation"


class PatientCreate(PatientBase):
    pass


class Patient(PatientBase):
    id: str
    uhid: str
    created_at: str


# ---------- Daily Medical Reports ----------

class SymptomsPayload(BaseModel):
    fever: Optional[float] = None
    pain_level: int = Field(0, ge=0, le=10)
    cough: bool = False
    stomach_upset: bool = False
    bp: Optional[str] = None
    sugar_mgdl: Optional[int] = None
    medication_taken: bool = True
    notes: str = ""
    raw_symptoms: list[str] = Field(default_factory=list)


class DailyReportCreate(BaseModel):
    patient_id: str
    doctor_id: str
    report_date: Optional[str] = None
    symptoms: SymptomsPayload


class DailyMedicalReport(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    report_date: str
    symptoms_json: dict[str, Any]
    severity: Literal["normal", "attention", "urgent"]
    ai_summary: str
    source: Literal["patient_portal", "doctor_entry", "whatsapp_day4"] = "patient_portal"


# ---------- Prescriptions ----------

class PrescriptionMedicine(BaseModel):
    name: str
    generic_salt: Optional[str] = None
    dosage: str  # e.g. "1-0-1"
    timing: str  # e.g. "After Food"
    duration_days: int = 5
    hindi_instruction: Optional[str] = None


class PrescriptionCreate(BaseModel):
    patient_id: str
    doctor_id: str
    diagnosis: str
    start_date: Optional[str] = None
    duration_days: int = Field(5, ge=1, le=90)
    medicines: list[PrescriptionMedicine] = Field(default_factory=list)
    hindi_explanation: Optional[str] = None
    image_url: Optional[str] = None


class Prescription(BaseModel):
    id: str
    patient_id: str
    doctor_id: str
    diagnosis: str
    image_url: Optional[str] = None
    medicines: list[PrescriptionMedicine] = Field(default_factory=list)
    hindi_explanation: str
    start_date: str
    duration_days: int
    reminder_sent: bool = False
    reminder_sent_at: Optional[str] = None
    patient_reply: Optional[str] = None
    follow_up_requested: bool = False


# ---------- Indian Medicine Reference ----------

class IndianMedicineRef(BaseModel):
    id: str
    brand_name: str
    generic_salt: str
    category: str
    approved_in_india: Literal["Yes", "No"]
    regulatory_status: Literal["Approved", "Restricted (Schedule H/H1)", "Banned / FDC Prohibited"]
    dosage_params: str
    warnings: str
    prescription_required: bool


# ---------- AI Agent Request / Response ----------

class DoctorSummaryRequest(BaseModel):
    doctor_id: str


class MedicineCheckRequest(BaseModel):
    query: str = Field(..., min_length=2)


class DiseaseSuggestionRequest(BaseModel):
    symptoms_text: str = Field(..., min_length=3)
    clinic_id: Optional[str] = None


class ReminderReplyRequest(BaseModel):
    reply_text: str = Field(..., min_length=1)
    follow_up_requested: bool = False


class ChatMessageRequest(BaseModel):
    agent: Literal["doctor", "global"] = "doctor"
    message: str = Field(..., min_length=1)
    doctor_id: Optional[str] = None
    patient_id: Optional[str] = None
