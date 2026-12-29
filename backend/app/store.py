"""
Data repository for ArogyaAI.
Uses MongoDB (via app.db.mongo) when connected, with clean automatic
fallback to in-memory storage if MongoDB is not running yet.
"""

from __future__ import annotations

from copy import deepcopy
from datetime import date, timedelta
from typing import Any
from uuid import uuid4

from app.config import settings
from app.db import COLLECTION_NAMES, mongo
from app.services.auth_service import hash_password


def _days_ago(days: int) -> str:
    return (date.today() - timedelta(days=days)).isoformat()


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid4().hex[:8]}"


def build_seed_data() -> dict[str, list[dict[str, Any]]]:
    return {
        "users": [
            {
                "id": "usr-admin-01",
                "name": "Clinic Administrator",
                "email": "admin@arogyacare.in",
                "password_hash": hash_password("admin123"),
                "role": "admin",
                "phone": "+91 98220 00001",
                "doctor_id": None,
                "patient_id": None,
                "clinic_id": "cln-01",
                "created_at": _days_ago(180),
            },
            {
                "id": "usr-doc-01",
                "name": "Dr. Arvind Kulkarni",
                "email": "a.kulkarni@arogyacare.in",
                "password_hash": hash_password("doctor123"),
                "role": "doctor",
                "phone": "+91 98220 44120",
                "doctor_id": "doc-01",
                "patient_id": None,
                "clinic_id": "cln-01",
                "created_at": _days_ago(160),
            },
            {
                "id": "usr-pat-01",
                "name": "Rajesh Sharma",
                "email": "rajesh.sharma@patient.in",
                "password_hash": hash_password("patient123"),
                "role": "patient",
                "phone": "+91 98230 11204",
                "doctor_id": None,
                "patient_id": "pat-01",
                "clinic_id": "cln-01",
                "created_at": _days_ago(14),
            },
        ],
        "clinics": [
            {
                "id": "cln-01",
                "name": "Arogya Care Multispeciality Clinic",
                "address": "Plot 14, Shivaji Nagar, FC Road",
                "city": "Pune",
                "registration_no": "MH-PUN-2024-08421",
                "phone": "+91 20 2553 4410",
                "created_at": _days_ago(180),
            },
            {
                "id": "cln-02",
                "name": "Surya Polyclinic & Diagnostics",
                "address": "22, Indiranagar 100 Feet Road",
                "city": "Bengaluru",
                "registration_no": "KA-BLR-2024-11904",
                "phone": "+91 80 4128 7720",
                "created_at": _days_ago(120),
            },
        ],
        "clinic_sections": [
            {
                "id": "sec-01",
                "clinic_id": "cln-01",
                "section_name": "General Medicine",
                "description": "Primary care, fever management, diabetes, hypertension, and gastro care.",
                "floor_wing": "Ground Floor · Wing A",
            },
            {
                "id": "sec-02",
                "clinic_id": "cln-01",
                "section_name": "Orthopedics",
                "description": "Joint pain, fractures, spine evaluation, and physiotherapy referrals.",
                "floor_wing": "First Floor · Wing B",
            },
            {
                "id": "sec-03",
                "clinic_id": "cln-01",
                "section_name": "Dermatology",
                "description": "Skin infections, eczema, hair loss, and allergy management.",
                "floor_wing": "First Floor · Wing A",
            },
            {
                "id": "sec-04",
                "clinic_id": "cln-01",
                "section_name": "Pediatrics",
                "description": "Childhood immunizations, growth tracking, and acute pediatric care.",
                "floor_wing": "Second Floor · Wing A",
            },
            {
                "id": "sec-05",
                "clinic_id": "cln-02",
                "section_name": "General Medicine",
                "description": "Preventive checkups, metabolic care, and acute viral illnesses.",
                "floor_wing": "Ground Floor",
            },
            {
                "id": "sec-06",
                "clinic_id": "cln-02",
                "section_name": "Cardiology",
                "description": "ECG evaluation, hypertension clinics, and chest pain triage.",
                "floor_wing": "First Floor",
            },
        ],
        "doctors": [
            {
                "id": "doc-01",
                "clinic_id": "cln-01",
                "section_id": "sec-01",
                "name": "Dr. Arvind Kulkarni",
                "specialization": "Internal Medicine",
                "qualification": "MBBS, MD (Medicine)",
                "experience_years": 14,
                "consultation_fee": 700,
                "phone": "+91 98220 44120",
                "email": "a.kulkarni@arogyacare.in",
                "availability": "Mon–Sat, 9:30 AM – 1:30 PM",
                "status": "active",
                "reg_no": "MMC-2012-04819",
            },
            {
                "id": "doc-02",
                "clinic_id": "cln-01",
                "section_id": "sec-02",
                "name": "Dr. Rohan Deshmukh",
                "specialization": "Orthopedic Surgery",
                "qualification": "MBBS, MS (Ortho)",
                "experience_years": 11,
                "consultation_fee": 900,
                "phone": "+91 98501 77213",
                "email": "r.deshmukh@arogyacare.in",
                "availability": "Mon–Fri, 11:00 AM – 5:00 PM",
                "status": "active",
                "reg_no": "MMC-2015-09122",
            },
            {
                "id": "doc-03",
                "clinic_id": "cln-01",
                "section_id": "sec-03",
                "name": "Dr. Sneha Iyer",
                "specialization": "Clinical Dermatology",
                "qualification": "MBBS, DVD, DNB",
                "experience_years": 9,
                "consultation_fee": 800,
                "phone": "+91 97654 22190",
                "email": "s.iyer@arogyacare.in",
                "availability": "Tue–Sat, 2:00 PM – 7:00 PM",
                "status": "active",
                "reg_no": "MMC-2017-03310",
            },
            {
                "id": "doc-04",
                "clinic_id": "cln-01",
                "section_id": "sec-04",
                "name": "Dr. Ananya Joshi",
                "specialization": "Pediatrics & Neonatology",
                "qualification": "MBBS, DCH, MD (Peds)",
                "experience_years": 10,
                "consultation_fee": 650,
                "phone": "+91 98902 66401",
                "email": "a.joshi@arogyacare.in",
                "availability": "Mon–Sat, 10:00 AM – 4:00 PM",
                "status": "active",
                "reg_no": "MMC-2016-05548",
            },
            {
                "id": "doc-05",
                "clinic_id": "cln-02",
                "section_id": "sec-05",
                "name": "Dr. Karthik Menon",
                "specialization": "Family & General Medicine",
                "qualification": "MBBS, MD (Gen Med)",
                "experience_years": 12,
                "consultation_fee": 750,
                "phone": "+91 99001 38422",
                "email": "k.menon@suryapoly.in",
                "availability": "Mon–Sat, 9:00 AM – 3:00 PM",
                "status": "active",
                "reg_no": "KMC-2014-10287",
            },
            {
                "id": "doc-06",
                "clinic_id": "cln-02",
                "section_id": "sec-06",
                "name": "Dr. Kavita Rao",
                "specialization": "Preventive Cardiology",
                "qualification": "MBBS, MD, DM (Cardio)",
                "experience_years": 16,
                "consultation_fee": 1200,
                "phone": "+91 98450 91234",
                "email": "k.rao@suryapoly.in",
                "availability": "Mon–Fri, 10:00 AM – 4:30 PM",
                "status": "on_leave",
                "reg_no": "KMC-2010-06119",
            },
        ],
        "doctor_payments": [
            {
                "id": "pay-01",
                "doctor_id": "doc-01",
                "total_earned": 184500,
                "amount_paid": 145000,
                "pending_amount": 39500,
                "status": "partial",
                "last_settlement_date": _days_ago(9),
                "transactions": [
                    {"date": _days_ago(9), "amount": 65000, "mode": "NEFT", "reference": "UTR88421093"},
                    {"date": _days_ago(39), "amount": 80000, "mode": "NEFT", "reference": "UTR77319044"},
                ],
            },
            {
                "id": "pay-02",
                "doctor_id": "doc-02",
                "total_earned": 142000,
                "amount_paid": 142000,
                "pending_amount": 0,
                "status": "settled",
                "last_settlement_date": _days_ago(4),
                "transactions": [
                    {"date": _days_ago(4), "amount": 72000, "mode": "RTGS", "reference": "UTR99210481"},
                ],
            },
            {
                "id": "pay-03",
                "doctor_id": "doc-03",
                "total_earned": 96800,
                "amount_paid": 52000,
                "pending_amount": 44800,
                "status": "partial",
                "last_settlement_date": _days_ago(15),
                "transactions": [
                    {"date": _days_ago(15), "amount": 52000, "mode": "UPI", "reference": "UPI6029144821"},
                ],
            },
            {
                "id": "pay-04",
                "doctor_id": "doc-04",
                "total_earned": 78000,
                "amount_paid": 0,
                "pending_amount": 78000,
                "status": "pending",
                "last_settlement_date": None,
                "transactions": [],
            },
            {
                "id": "pay-05",
                "doctor_id": "doc-05",
                "total_earned": 124500,
                "amount_paid": 100000,
                "pending_amount": 24500,
                "status": "partial",
                "last_settlement_date": _days_ago(7),
                "transactions": [
                    {"date": _days_ago(7), "amount": 100000, "mode": "NEFT", "reference": "UTR88310294"},
                ],
            },
            {
                "id": "pay-06",
                "doctor_id": "doc-06",
                "total_earned": 156000,
                "amount_paid": 156000,
                "pending_amount": 0,
                "status": "settled",
                "last_settlement_date": _days_ago(11),
                "transactions": [
                    {"date": _days_ago(11), "amount": 156000, "mode": "RTGS", "reference": "UTR88001928"},
                ],
            },
        ],
        "patients": [
            {
                "id": "pat-01",
                "uhid": "AR-2026-0104",
                "name": "Rajesh Sharma",
                "age": 46,
                "gender": "Male",
                "phone_whatsapp": "+91 98230 11204",
                "assigned_doctor_id": "doc-01",
                "clinic_id": "cln-01",
                "blood_group": "B+",
                "primary_condition": "Acute Gastritis & Acid Reflux",
                "created_at": _days_ago(14),
            },
            {
                "id": "pat-02",
                "uhid": "AR-2026-0118",
                "name": "Priya Nair",
                "age": 34,
                "gender": "Female",
                "phone_whatsapp": "+91 97640 88219",
                "assigned_doctor_id": "doc-01",
                "clinic_id": "cln-01",
                "blood_group": "O+",
                "primary_condition": "Viral Fever & Persistent Cough",
                "created_at": _days_ago(6),
            },
            {
                "id": "pat-03",
                "uhid": "AR-2026-0122",
                "name": "Suresh Patil",
                "age": 58,
                "gender": "Male",
                "phone_whatsapp": "+91 98221 55432",
                "assigned_doctor_id": "doc-01",
                "clinic_id": "cln-01",
                "blood_group": "A+",
                "primary_condition": "Type 2 Diabetes & Hypertension",
                "created_at": _days_ago(45),
            },
            {
                "id": "pat-04",
                "uhid": "AR-2026-0131",
                "name": "Meera Kulkarni",
                "age": 52,
                "gender": "Female",
                "phone_whatsapp": "+91 98904 33910",
                "assigned_doctor_id": "doc-02",
                "clinic_id": "cln-01",
                "blood_group": "AB+",
                "primary_condition": "Knee Osteoarthritis",
                "created_at": _days_ago(20),
            },
            {
                "id": "pat-05",
                "uhid": "AR-2026-0140",
                "name": "Amit Verma",
                "age": 29,
                "gender": "Male",
                "phone_whatsapp": "+91 99210 77812",
                "assigned_doctor_id": "doc-03",
                "clinic_id": "cln-01",
                "blood_group": "O-",
                "primary_condition": "Allergic Contact Dermatitis",
                "created_at": _days_ago(8),
            },
            {
                "id": "pat-06",
                "uhid": "AR-2026-0145",
                "name": "Aarav Joshi",
                "age": 7,
                "gender": "Male",
                "phone_whatsapp": "+91 98500 22314",
                "assigned_doctor_id": "doc-04",
                "clinic_id": "cln-01",
                "blood_group": "A+",
                "primary_condition": "Acute Upper Respiratory Infection",
                "created_at": _days_ago(5),
            },
            {
                "id": "pat-07",
                "uhid": "AR-2026-0151",
                "name": "Deepak Hegde",
                "age": 41,
                "gender": "Male",
                "phone_whatsapp": "+91 99002 61209",
                "assigned_doctor_id": "doc-05",
                "clinic_id": "cln-02",
                "blood_group": "B+",
                "primary_condition": "Seasonal Migraine & Fatigue",
                "created_at": _days_ago(9),
            },
            {
                "id": "pat-08",
                "uhid": "AR-2026-0158",
                "name": "Lakshmi Narayanan",
                "age": 61,
                "gender": "Female",
                "phone_whatsapp": "+91 98451 44019",
                "assigned_doctor_id": "doc-06",
                "clinic_id": "cln-02",
                "blood_group": "O+",
                "primary_condition": "Uncontrolled Hypertension",
                "created_at": _days_ago(30),
            },
        ],
        "daily_medical_reports": [
            {
                "id": "rep-01",
                "patient_id": "pat-01",
                "doctor_id": "doc-01",
                "report_date": _days_ago(0),
                "symptoms_json": {
                    "fever": 98.4,
                    "pain_level": 3,
                    "cough": False,
                    "stomach_upset": True,
                    "bp": "124/80",
                    "sugar_mgdl": 112,
                    "medication_taken": True,
                    "notes": "Mild acidity after lunch, much better than Day 1.",
                    "raw_symptoms": ["Mild acidity", "Post-meal discomfort"],
                },
                "severity": "normal",
                "ai_summary": "Steady improvement in gastritis symptoms. Mild residual post-meal acidity; continue current course and dietary precautions.",
                "source": "patient_portal",
            },
            {
                "id": "rep-02",
                "patient_id": "pat-02",
                "doctor_id": "doc-01",
                "report_date": _days_ago(0),
                "symptoms_json": {
                    "fever": 101.8,
                    "pain_level": 6,
                    "cough": True,
                    "stomach_upset": False,
                    "bp": "118/76",
                    "sugar_mgdl": 104,
                    "medication_taken": True,
                    "notes": "Fever spiked again last evening with dry cough and chest tightness.",
                    "raw_symptoms": ["High fever (101.8°F)", "Persistent dry cough", "Mild chest tightness"],
                },
                "severity": "urgent",
                "ai_summary": "High fever spike (101.8°F) on Day 4 with persistent dry cough. Recommend same-day clinical reassessment and SpO2 check.",
                "source": "patient_portal",
            },
            {
                "id": "rep-03",
                "patient_id": "pat-03",
                "doctor_id": "doc-01",
                "report_date": _days_ago(0),
                "symptoms_json": {
                    "fever": 98.6,
                    "pain_level": 2,
                    "cough": False,
                    "stomach_upset": False,
                    "bp": "148/94",
                    "sugar_mgdl": 218,
                    "medication_taken": False,
                    "notes": "Missed morning Metformin dose due to travel; fasting sugar elevated.",
                    "raw_symptoms": ["Elevated BP (148/94)", "Fasting glucose 218 mg/dL", "Missed dose"],
                },
                "severity": "attention",
                "ai_summary": "Adherence gap noted (missed morning dose) correlating with elevated BP (148/94) and glucose (218 mg/dL). Reinforce dose timing.",
                "source": "patient_portal",
            },
            {
                "id": "rep-04",
                "patient_id": "pat-04",
                "doctor_id": "doc-02",
                "report_date": _days_ago(1),
                "symptoms_json": {
                    "fever": 98.4,
                    "pain_level": 5,
                    "cough": False,
                    "stomach_upset": False,
                    "bp": "130/84",
                    "sugar_mgdl": None,
                    "medication_taken": True,
                    "notes": "Morning stiffness in right knee lasts about 25 minutes.",
                    "raw_symptoms": ["Right knee stiffness", "Moderate joint pain (5/10)"],
                },
                "severity": "attention",
                "ai_summary": "Moderate osteoarthritis discomfort persists on stairs. Consider adding gentle quad strengthening and reviewing analgesic duration.",
                "source": "doctor_entry",
            },
            {
                "id": "rep-05",
                "patient_id": "pat-05",
                "doctor_id": "doc-03",
                "report_date": _days_ago(0),
                "symptoms_json": {
                    "fever": 98.2,
                    "pain_level": 2,
                    "cough": False,
                    "stomach_upset": False,
                    "bp": None,
                    "sugar_mgdl": None,
                    "medication_taken": True,
                    "notes": "Redness on forearms reduced visibly; mild itching at night.",
                    "raw_symptoms": ["Reducing erythema", "Mild nocturnal pruritus"],
                },
                "severity": "normal",
                "ai_summary": "Good response to topical regimen. Continue barrier moisturizer and avoid known detergent trigger.",
                "source": "patient_portal",
            },
            {
                "id": "rep-06",
                "patient_id": "pat-06",
                "doctor_id": "doc-04",
                "report_date": _days_ago(0),
                "symptoms_json": {
                    "fever": 99.6,
                    "pain_level": 3,
                    "cough": True,
                    "stomach_upset": False,
                    "bp": None,
                    "sugar_mgdl": None,
                    "medication_taken": True,
                    "notes": "Eating better today; mild runny nose and occasional cough.",
                    "raw_symptoms": ["Low-grade fever (99.6°F)", "Mild cough"],
                },
                "severity": "normal",
                "ai_summary": "Improving appetite and declining temperature trend. Hydration and saline nasal drops advised.",
                "source": "patient_portal",
            },
            {
                "id": "rep-07",
                "patient_id": "pat-08",
                "doctor_id": "doc-06",
                "report_date": _days_ago(0),
                "symptoms_json": {
                    "fever": 98.4,
                    "pain_level": 4,
                    "cough": False,
                    "stomach_upset": False,
                    "bp": "162/102",
                    "sugar_mgdl": 134,
                    "medication_taken": True,
                    "notes": "Headache and mild dizziness since waking up.",
                    "raw_symptoms": ["Severe BP elevation (162/102)", "Morning dizziness", "Occipital headache"],
                },
                "severity": "urgent",
                "ai_summary": "Hypertensive spike (162/102) with dizziness. Urgent tele-consult or clinic BP recheck recommended today.",
                "source": "patient_portal",
            },
        ],
        "prescriptions": [
            {
                "id": "rx-01",
                "patient_id": "pat-01",
                "doctor_id": "doc-01",
                "diagnosis": "Acute Gastritis",
                "image_url": None,
                "medicines": [
                    {
                        "name": "Pantoprazole 40mg (Pan-40)",
                        "generic_salt": "Pantoprazole",
                        "dosage": "1-0-0",
                        "timing": "Before Breakfast",
                        "duration_days": 5,
                        "hindi_instruction": "सुबह नाश्ते से 30 मिनट पहले 1 गोली लें।",
                    },
                    {
                        "name": "Sucralfate Syrup 10ml",
                        "generic_salt": "Sucralfate",
                        "dosage": "1-0-1",
                        "timing": "After Food",
                        "duration_days": 5,
                        "hindi_instruction": "दोपहर और रात के खाने के बाद 2 चम्मच (10ml) पिएं।",
                    },
                ],
                "hindi_explanation": "नमस्ते राजेश जी, आपकी दवाई 5 दिन का कोर्स है। Pan-40 सुबह खाली पेट नाश्ते से पहले 1 गोली लें। Sucralfate सिरप खाने के बाद सुबह और रात 10ml लें। तीखा और तला हुआ खाना न खाएं।",
                "start_date": _days_ago(3),
                "duration_days": 5,
                "reminder_sent": False,
                "reminder_sent_at": None,
                "patient_reply": None,
                "follow_up_requested": False,
            },
            {
                "id": "rx-02",
                "patient_id": "pat-02",
                "doctor_id": "doc-01",
                "diagnosis": "Viral Fever with Dry Cough",
                "image_url": None,
                "medicines": [
                    {
                        "name": "Dolo-650 (Paracetamol)",
                        "generic_salt": "Paracetamol 650mg",
                        "dosage": "1-1-1",
                        "timing": "After Food",
                        "duration_days": 5,
                        "hindi_instruction": "सुबह, दोपहर और रात खाने के बाद 1 गोली (बुखार होने पर)।",
                    },
                    {
                        "name": "Azithromycin 500mg",
                        "generic_salt": "Azithromycin",
                        "dosage": "1-0-0",
                        "timing": "After Food",
                        "duration_days": 5,
                        "hindi_instruction": "दिन में एक बार, खाने के बाद 1 गोली।",
                    },
                ],
                "hindi_explanation": "Dolo-650 बुखार या बदन दर्द होने पर खाने के बाद सुबह-दोपहर-रात 1 गोली लें। Azithromycin 500mg दिन में केवल 1 बार खाने के बाद लें और खूब गर्म पानी पिएं।",
                "start_date": _days_ago(3),
                "duration_days": 5,
                "reminder_sent": True,
                "reminder_sent_at": _days_ago(0),
                "patient_reply": "Bukhar kal raat ko phir se 101.8 hua tha, doctor se milna chahti hu.",
                "follow_up_requested": True,
            },
            {
                "id": "rx-03",
                "patient_id": "pat-03",
                "doctor_id": "doc-01",
                "diagnosis": "Type 2 Diabetes & HTN Maintenance",
                "image_url": None,
                "medicines": [
                    {
                        "name": "Glycomet-500 (Metformin)",
                        "generic_salt": "Metformin Hydrochloride 500mg",
                        "dosage": "1-0-1",
                        "timing": "After Food",
                        "duration_days": 30,
                        "hindi_instruction": "सुबह और रात के खाने के तुरंत बाद 1 गोली।",
                    },
                    {
                        "name": "Telma 40 (Telmisartan)",
                        "generic_salt": "Telmisartan 40mg",
                        "dosage": "1-0-0",
                        "timing": "Morning",
                        "duration_days": 30,
                        "hindi_instruction": "सुबह रोज़ एक ही समय पर 1 गोली लें।",
                    },
                ],
                "hindi_explanation": "सुगर कंट्रोल के लिए Glycomet-500 सुबह-रात खाने के बाद 1 गोली लें। BP के लिए Telma 40 रोज़ सुबह एक ही समय पर 1 गोली लें और दवाई बीच में न छोड़ें।",
                "start_date": _days_ago(12),
                "duration_days": 30,
                "reminder_sent": False,
                "reminder_sent_at": None,
                "patient_reply": None,
                "follow_up_requested": False,
            },
            {
                "id": "rx-04",
                "patient_id": "pat-05",
                "doctor_id": "doc-03",
                "diagnosis": "Allergic Contact Dermatitis",
                "image_url": None,
                "medicines": [
                    {
                        "name": "Cetirizine 10mg",
                        "generic_salt": "Cetirizine Hydrochloride",
                        "dosage": "0-0-1",
                        "timing": "After Dinner",
                        "duration_days": 5,
                        "hindi_instruction": "रात को खाने के बाद 1 गोली लें (नींद आ सकती है)।",
                    }
                ],
                "hindi_explanation": "खुजली के लिए Cetirizine 10mg रोज़ रात को सोने से पहले 1 गोली लें। दिन में गाड़ी चलाते समय सावधानी रखें।",
                "start_date": _days_ago(3),
                "duration_days": 5,
                "reminder_sent": False,
                "reminder_sent_at": None,
                "patient_reply": None,
                "follow_up_requested": False,
            },
            {
                "id": "rx-05",
                "patient_id": "pat-06",
                "doctor_id": "doc-04",
                "diagnosis": "Acute Upper Respiratory Infection",
                "image_url": None,
                "medicines": [
                    {
                        "name": "Calpol 250mg Suspension",
                        "generic_salt": "Paracetamol Pediatric",
                        "dosage": "1-0-1",
                        "timing": "After Food",
                        "duration_days": 5,
                        "hindi_instruction": "सुबह और रात खाने के बाद 5ml दवा पिलाएं।",
                    }
                ],
                "hindi_explanation": "बच्चे को बुखार होने पर Calpol 250mg सिरप सुबह-रात खाने के बाद 5ml दें। नाक बंद होने पर सेलाइन ड्रॉप्स का उपयोग करें।",
                "start_date": _days_ago(2),
                "duration_days": 5,
                "reminder_sent": False,
                "reminder_sent_at": None,
                "patient_reply": None,
                "follow_up_requested": False,
            },
        ],
        "indian_medicines_ref": [
            {
                "id": "med-01",
                "brand_name": "Dolo-650",
                "generic_salt": "Paracetamol 650mg",
                "category": "Analgesic / Antipyretic",
                "approved_in_india": "Yes",
                "regulatory_status": "Approved",
                "dosage_params": "Adults: 500–650mg every 6–8 hours as needed. Max 4,000mg/day.",
                "warnings": "Avoid exceeding 4g/day due to hepatotoxicity risk. Use caution in liver disease or regular alcohol intake.",
                "prescription_required": False,
            },
            {
                "id": "med-02",
                "brand_name": "Pan-40",
                "generic_salt": "Pantoprazole 40mg",
                "category": "Proton Pump Inhibitor (PPI)",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 40mg once daily, 30–45 minutes before breakfast.",
                "warnings": "Long-term unsupervised use (>8 weeks) may lower Vitamin B12 and magnesium levels.",
                "prescription_required": True,
            },
            {
                "id": "med-03",
                "brand_name": "Augmentin 625 Duo",
                "generic_salt": "Amoxicillin 500mg + Clavulanic Acid 125mg",
                "category": "Antibiotic (Beta-lactam)",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 1 tablet twice daily (1-0-1) after food for 5–7 days.",
                "warnings": "Complete full prescribed course. Contraindicated in penicillin allergy; may cause mild diarrhea.",
                "prescription_required": True,
            },
            {
                "id": "med-04",
                "brand_name": "Glycomet-500",
                "generic_salt": "Metformin Hydrochloride 500mg",
                "category": "Antidiabetic (Biguanide)",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 500mg once or twice daily with or after meals.",
                "warnings": "Monitor renal function (eGFR) periodically. Rare risk of lactic acidosis in severe kidney/liver impairment.",
                "prescription_required": True,
            },
            {
                "id": "med-05",
                "brand_name": "Telma 40",
                "generic_salt": "Telmisartan 40mg",
                "category": "Antihypertensive (ARB)",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 40mg once daily at the same time each day.",
                "warnings": "Contraindicated in pregnancy. Monitor serum potassium and blood pressure regularly.",
                "prescription_required": True,
            },
            {
                "id": "med-06",
                "brand_name": "Cetirizine 10mg",
                "generic_salt": "Cetirizine Hydrochloride 10mg",
                "category": "Antihistamine",
                "approved_in_india": "Yes",
                "regulatory_status": "Approved",
                "dosage_params": "Adults: 10mg once daily, preferably at night.",
                "warnings": "May cause mild drowsiness; avoid driving or operating heavy machinery after dosing.",
                "prescription_required": False,
            },
            {
                "id": "med-07",
                "brand_name": "Azithral 500",
                "generic_salt": "Azithromycin 500mg",
                "category": "Macrolide Antibiotic",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 500mg once daily for 3–5 days, strictly as prescribed.",
                "warnings": "Not effective for viral infections. Caution in patients with cardiac arrhythmia/QT prolongation.",
                "prescription_required": True,
            },
            {
                "id": "med-08",
                "brand_name": "Nimesulide + Paracetamol (FDC)",
                "generic_salt": "Nimesulide 100mg + Paracetamol 325mg",
                "category": "NSAID Fixed-Dose Combination",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "Not recommended — prohibited/restricted under Indian CDSCO advisories for general pediatric and certain FDC uses.",
                "warnings": "High risk of liver toxicity and GI bleeding. Consult a doctor for safer single-molecule alternatives like Paracetamol or Ibuprofen.",
                "prescription_required": True,
            },
            {
                "id": "med-09",
                "brand_name": "Rofecoxib",
                "generic_salt": "Rofecoxib",
                "category": "COX-2 Inhibitor NSAID",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "BANNED — No approved dosage in India.",
                "warnings": "Withdrawn and banned in India due to severe cardiovascular risks (heart attack and stroke).",
                "prescription_required": True,
            },
            {
                "id": "med-10",
                "brand_name": "Phenformin",
                "generic_salt": "Phenformin Hydrochloride",
                "category": "Legacy Antidiabetic",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "BANNED — No approved dosage in India.",
                "warnings": "Banned under Drugs & Cosmetics Act due to high risk of fatal lactic acidosis. Use Metformin as prescribed.",
                "prescription_required": True,
            },
            {
                "id": "med-11",
                "brand_name": "Chlorpheniramine + Phenylephrine (Under 4 yrs)",
                "generic_salt": "Chlorpheniramine Maleate + Phenylephrine",
                "category": "Pediatric Cold FDC",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "NOT APPROVED for children under 4 years of age per CDSCO notification.",
                "warnings": "Prohibited in children below 4 years due to serious adverse event risk. Use saline nasal drops for infants/toddlers.",
                "prescription_required": True,
            },
            {
                "id": "med-12",
                "brand_name": "Montair LC",
                "generic_salt": "Montelukast 10mg + Levocetirizine 5mg",
                "category": "Anti-allergic Combination",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 1 tablet once daily at bedtime.",
                "warnings": "May cause drowsiness or rare mood changes. Take strictly under physician guidance.",
                "prescription_required": True,
            },
            {
                "id": "med-13",
                "brand_name": "Shelcal 500",
                "generic_salt": "Calcium Carbonate 500mg + Vitamin D3 250 IU",
                "category": "Mineral / Vitamin Supplement",
                "approved_in_india": "Yes",
                "regulatory_status": "Approved",
                "dosage_params": "Adults: 1 tablet once or twice daily after food.",
                "warnings": "Take separately from iron or thyroid tablets (2-hour gap).",
                "prescription_required": False,
            },
            {
                "id": "med-14",
                "brand_name": "Ecosprin 75",
                "generic_salt": "Aspirin 75mg (Gastro-resistant)",
                "category": "Antiplatelet / Cardiac",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 75mg once daily after food for cardiovascular prophylaxis.",
                "warnings": "Risk of GI bleeding. Avoid in active peptic ulcer or dengue fever.",
                "prescription_required": True,
            },
            {
                "id": "med-15",
                "brand_name": "Atorva 10",
                "generic_salt": "Atorvastatin 10mg",
                "category": "Lipid-Lowering Statin",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 10–40mg once daily, preferably at night.",
                "warnings": "Report unexplained muscle pain or weakness. Periodic LFT monitoring advised.",
                "prescription_required": True,
            },
            {
                "id": "med-16",
                "brand_name": "Amlong 5",
                "generic_salt": "Amlodipine 5mg",
                "category": "Calcium Channel Blocker",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 5mg once daily for hypertension or angina.",
                "warnings": "May cause mild ankle swelling or dizziness on standing.",
                "prescription_required": True,
            },
            {
                "id": "med-17",
                "brand_name": "Thyronorm 50",
                "generic_salt": "Levothyroxine Sodium 50mcg",
                "category": "Thyroid Hormone",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: Take on an empty stomach 45–60 minutes before breakfast.",
                "warnings": "Avoid taking with calcium, iron, or coffee within 4 hours.",
                "prescription_required": True,
            },
            {
                "id": "med-18",
                "brand_name": "Rantac 150",
                "generic_salt": "Ranitidine Hydrochloride 150mg",
                "category": "H2 Receptor Blocker",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 150mg twice daily as prescribed.",
                "warnings": "Verify NDMA-free certified batch; clinicians often prefer Pantoprazole/Famotidine.",
                "prescription_required": True,
            },
            {
                "id": "med-19",
                "brand_name": "Sibutramine",
                "generic_salt": "Sibutramine",
                "category": "Weight-Loss Agent",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "BANNED — No approved dosage in India.",
                "warnings": "Banned in India due to increased risk of heart attack and stroke.",
                "prescription_required": True,
            },
            {
                "id": "med-20",
                "brand_name": "Cisapride",
                "generic_salt": "Cisapride Monohydrate",
                "category": "Gastroprokinetic",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "BANNED — No approved dosage in India.",
                "warnings": "Prohibited due to life-threatening cardiac arrhythmia (QT prolongation) risk.",
                "prescription_required": True,
            },
            {
                "id": "med-21",
                "brand_name": "Pioglitazone + Metformin + Glimepiride (High-dose FDC)",
                "generic_salt": "Pioglitazone + Metformin + Glimepiride",
                "category": "Antidiabetic FDC",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Strictly prescribed individualized dosing with meals.",
                "warnings": "Monitor HbA1c, fluid retention, and hypoglycemia risk closely.",
                "prescription_required": True,
            },
            {
                "id": "med-22",
                "brand_name": "Mefenamic Acid + Paracetamol (Meftal-Spas type)",
                "generic_salt": "Mefenamic Acid 250mg + Dicyclomine 10mg",
                "category": "Antispasmodic / NSAID",
                "approved_in_india": "Yes",
                "regulatory_status": "Restricted (Schedule H/H1)",
                "dosage_params": "Adults: 1 tablet as needed for abdominal cramps, after food.",
                "warnings": "Avoid unsupervised prolonged use; rare risk of DRESS syndrome per IPC safety alert.",
                "prescription_required": True,
            },
            {
                "id": "med-23",
                "brand_name": "Analgin (Metamizole)",
                "generic_salt": "Metamizole Sodium",
                "category": "NSAID / Analgesic",
                "approved_in_india": "No",
                "regulatory_status": "Banned / FDC Prohibited",
                "dosage_params": "BANNED / Severely restricted for general analgesic use.",
                "warnings": "Associated with agranulocytosis (severe white blood cell drop). Use Paracetamol instead.",
                "prescription_required": True,
            },
            {
                "id": "med-24",
                "brand_name": "Calpol 250 Suspension",
                "generic_salt": "Paracetamol Pediatric 250mg/5ml",
                "category": "Pediatric Antipyretic",
                "approved_in_india": "Yes",
                "regulatory_status": "Approved",
                "dosage_params": "Weight-based: 10–15 mg/kg/dose every 6 hours as needed.",
                "warnings": "Always measure with calibrated syringe/cup. Consult pediatrician for infants.",
                "prescription_required": False,
            },
        ],
    }


class DataStore:
    def __init__(self) -> None:
        self._memory: dict[str, list[dict[str, Any]]] = build_seed_data()

    def init_storage(self) -> None:
        """Connect to MongoDB and auto-seed empty collections on first startup."""
        connected = mongo.connect()
        if connected and settings.MONGODB_SEED_ON_EMPTY:
            seed = build_seed_data()
            for name in COLLECTION_NAMES:
                col = mongo.collection(name)
                if col is not None and col.count_documents({}) == 0:
                    docs = [deepcopy(d) for d in seed.get(name, [])]
                    if docs:
                        col.insert_many(docs)

    def _list(self, name: str) -> list[dict[str, Any]]:
        if mongo.connected:
            col = mongo.collection(name)
            if col is not None:
                return list(col.find({}, {"_id": 0}))
        return self._memory[name]

    def _insert(self, name: str, doc: dict[str, Any], prepend: bool = False) -> dict[str, Any]:
        payload = deepcopy(doc)
        if mongo.connected:
            col = mongo.collection(name)
            if col is not None:
                col.insert_one(deepcopy(payload))
                return payload
        if prepend:
            self._memory[name].insert(0, payload)
        else:
            self._memory[name].append(payload)
        return payload

    def _upsert(self, name: str, doc: dict[str, Any]) -> dict[str, Any]:
        payload = deepcopy(doc)
        if mongo.connected:
            col = mongo.collection(name)
            if col is not None:
                col.replace_one({"id": payload["id"]}, deepcopy(payload), upsert=True)
                return payload
        items = self._memory[name]
        for idx, existing in enumerate(items):
            if existing["id"] == payload["id"]:
                items[idx] = payload
                return payload
        items.append(payload)
        return payload

    def _find_one(self, name: str, field: str, value: str) -> dict[str, Any] | None:
        if mongo.connected:
            col = mongo.collection(name)
            if col is not None:
                return col.find_one({field: value}, {"_id": 0})
        return next((item for item in self._memory[name] if item.get(field) == value), None)

    # Collection properties (read live from MongoDB when connected)
    @property
    def users(self) -> list[dict[str, Any]]:
        return self._list("users")

    @property
    def clinics(self) -> list[dict[str, Any]]:
        return self._list("clinics")

    @property
    def clinic_sections(self) -> list[dict[str, Any]]:
        return self._list("clinic_sections")

    @property
    def doctors(self) -> list[dict[str, Any]]:
        return self._list("doctors")

    @property
    def doctor_payments(self) -> list[dict[str, Any]]:
        return self._list("doctor_payments")

    @property
    def patients(self) -> list[dict[str, Any]]:
        return self._list("patients")

    @property
    def daily_medical_reports(self) -> list[dict[str, Any]]:
        return self._list("daily_medical_reports")

    @property
    def prescriptions(self) -> list[dict[str, Any]]:
        return self._list("prescriptions")

    @property
    def indian_medicines_ref(self) -> list[dict[str, Any]]:
        return self._list("indian_medicines_ref")

    # Write helpers (persist directly to MongoDB when connected)
    def add_user(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("users", doc)

    def add_clinic(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("clinics", doc)

    def add_section(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("clinic_sections", doc)

    def add_doctor(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("doctors", doc)

    def add_payment(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("doctor_payments", doc)

    def update_payment(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._upsert("doctor_payments", doc)

    def add_patient(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("patients", doc)

    def add_daily_report(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("daily_medical_reports", doc, prepend=True)

    def add_prescription(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._insert("prescriptions", doc, prepend=True)

    def update_prescription(self, doc: dict[str, Any]) -> dict[str, Any]:
        return self._upsert("prescriptions", doc)

    # Single-record helpers
    def get_user_by_email(self, email: str) -> dict[str, Any] | None:
        return self._find_one("users", "email", email.strip().lower())

    def get_clinic(self, clinic_id: str) -> dict[str, Any] | None:
        return self._find_one("clinics", "id", clinic_id)

    def get_section(self, section_id: str) -> dict[str, Any] | None:
        return self._find_one("clinic_sections", "id", section_id)

    def get_doctor(self, doctor_id: str) -> dict[str, Any] | None:
        return self._find_one("doctors", "id", doctor_id)

    def get_patient(self, patient_id: str) -> dict[str, Any] | None:
        return self._find_one("patients", "id", patient_id)

    def get_payment_for_doctor(self, doctor_id: str) -> dict[str, Any] | None:
        return self._find_one("doctor_payments", "doctor_id", doctor_id)

    def get_prescription(self, rx_id: str) -> dict[str, Any] | None:
        return self._find_one("prescriptions", "id", rx_id)

    def create_id(self, prefix: str) -> str:
        return _new_id(prefix)


store = DataStore()
