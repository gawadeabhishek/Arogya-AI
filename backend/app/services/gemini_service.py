from __future__ import annotations

import json
import re
from typing import Any
from app.config import settings
from app.services.medicine_service import search_indian_medicine
from app.store import store


def _try_gemini_text(prompt: str) -> str | None:
    if not settings.gemini_configured:
        return None
    try:
        from google import genai

        client = genai.Client(api_key=settings.gemini_API_KEY if hasattr(settings, "gemini_API_KEY") else settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=prompt,
        )
        return response.text.strip() if response.text else None
    except Exception:
        return None


def _try_gemini_vision(prompt: str, image_bytes: bytes, mime_type: str) -> str | None:
    if not settings.gemini_configured:
        return None
    try:
        from google import genai
        from google.genai import types

        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        response = client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=[
                types.Part.from_bytes(data=image_bytes, mime_type=mime_type),
                prompt,
            ],
        )
        return response.text.strip() if response.text else None
    except Exception:
        return None


def _extract_json(text: str) -> dict[str, Any] | None:
    try:
        return json.loads(text)
    except Exception:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except Exception:
                return None
    return None


def generate_doctor_daily_summary(doctor_id: str) -> dict[str, Any]:
    doctor = store.get_doctor(doctor_id)
    if not doctor:
        return {"error": "Doctor not found"}

    patients = [p for p in store.patients if p["assigned_doctor_id"] == doctor_id]
    reports = [r for r in store.daily_medical_reports if r["doctor_id"] == doctor_id]
    urgent = [r for r in reports if r["severity"] == "urgent"]
    attention = [r for r in reports if r["severity"] == "attention"]
    normal = [r for r in reports if r["severity"] == "normal"]

    def _p_name(pid: str) -> str:
        p = store.get_patient(pid)
        return p["name"] if p else pid

    context_lines = [
        f"- {_p_name(r['patient_id'])} ({r['report_date']}, {r['severity']}): {r['symptoms_json'].get('notes', '')} | Symptoms: {r['symptoms_json'].get('raw_symptoms', [])}"
        for r in reports
    ]
    prompt = (
        f"You are the Doctor AI Agent inside ArogyaAI assisting {doctor['name']} ({doctor['specialization']}). "
        "Write a concise, professional 4-line clinical morning briefing summarizing the daily patient logs below. "
        "Highlight urgent flags first, then attention cases, and actionable next steps. Do not use markdown asterisks or emojis.\n\n"
        + "\n".join(context_lines)
    )
    ai_text = _try_gemini_text(prompt)
    mode = "gemini_live" if ai_text else "clinical_sandbox"

    if not ai_text:
        if not reports:
            ai_text = f"No daily patient check-ins have been submitted under {doctor['name']} today. All {len(patients)} assigned patients are currently stable with no overdue escalations."
        else:
            parts = [
                f"Morning briefing for {doctor['name']} ({len(patients)} assigned patients, {len(reports)} daily logs reviewed)."
            ]
            if urgent:
                names = ", ".join(_p_name(r["patient_id"]) for r in urgent)
                parts.append(f"Urgent attention required for {names}: review elevated symptoms and consider same-day reassessment.")
            if attention:
                names = ", ".join(_p_name(r["patient_id"]) for r in attention)
                parts.append(f"Monitoring recommended for {names} due to adherence gaps or persistent discomfort.")
            if normal:
                parts.append(f"{len(normal)} patient(s) report steady recovery with good medication adherence.")
            ai_text = " ".join(parts)

    return {
        "doctor_id": doctor_id,
        "doctor_name": doctor["name"],
        "mode": mode,
        "counts": {
            "assigned_patients": len(patients),
            "total_reports": len(reports),
            "urgent": len(urgent),
            "attention": len(attention),
            "normal": len(normal),
        },
        "urgent_patients": [
            {
                "patient_id": r["patient_id"],
                "patient_name": _p_name(r["patient_id"]),
                "report_date": r["report_date"],
                "summary": r["ai_summary"],
            }
            for r in urgent
        ],
        "briefing": ai_text,
    }


def check_medicine_compliance(query: str) -> dict[str, Any]:
    local = search_indian_medicine(query)
    if local["found"]:
        med = local["primary_match"]
        answer = (
            f"Yes — {med['brand_name']} ({med['generic_salt']}) is approved in India under status '{med['regulatory_status']}'."
            if med["approved_in_india"] == "Yes"
            else f"No — {med['brand_name']} ({med['generic_salt']}) is NOT approved / is prohibited in India ({med['regulatory_status']})."
        )
        return {
            **local,
            "mode": "verified_dataset",
            "verdict_text": answer,
        }

    prompt = (
        f"You are the India Medicine Compliance Checker inside ArogyaAI. "
        f"Evaluate the medicine or salt '{query}' for approval status in India (CDSCO/Schedule H/banned FDCs). "
        "Reply strictly as JSON with keys: approved_in_india ('Yes' or 'No'), regulatory_status, generic_salt, dosage_params, warnings, verdict_text."
    )
    ai_raw = _try_gemini_text(prompt)
    parsed = _extract_json(ai_raw) if ai_raw else None
    if parsed:
        return {
            "found": True,
            "mode": "gemini_live",
            "approved_in_india": parsed.get("approved_in_india", "No"),
            "regulatory_status": parsed.get("regulatory_status", "Verify with CDSCO"),
            "primary_match": {
                "brand_name": query.strip().title(),
                "generic_salt": parsed.get("generic_salt", "Not specified"),
                "category": "AI-Verified Query",
                "approved_in_india": parsed.get("approved_in_india", "No"),
                "regulatory_status": parsed.get("regulatory_status", "Verify with CDSCO"),
                "dosage_params": parsed.get("dosage_params", "Consult a licensed physician."),
                "warnings": parsed.get("warnings", "Cross-verify with current CDSCO notifications."),
                "prescription_required": True,
            },
            "matches": [],
            "verdict_text": parsed.get("verdict_text", ""),
        }

    return {
        "found": False,
        "mode": "clinical_sandbox",
        "approved_in_india": "Unverified",
        "regulatory_status": "Not in local reference dataset",
        "primary_match": None,
        "matches": [],
        "verdict_text": (
            f"'{query}' was not found in the local Indian medicine compliance dataset. "
            "Add your GEMINI_API_KEY in backend/.env to enable live regulatory lookup, or verify manually on the CDSCO portal."
        ),
    }


def explain_prescription_image(
    image_bytes: bytes | None,
    mime_type: str,
    filename: str,
    manual_text: str = "",
) -> dict[str, Any]:
    prompt = (
        "You are the Hindi Prescription Explainer inside ArogyaAI. "
        "Carefully read this prescription image and extract every medicine with its dosage schedule (like 1-0-1), "
        "timing (before/after food), duration in days, and a crystal-clear simple Hindi explanation a patient in India can understand "
        "(e.g. 'Subah nashte ke baad 1 goli, raat ko khane se pehle 1 goli'). "
        "Reply strictly as JSON with keys: "
        "diagnosis, duration_days (integer), medicines (array of {name, dosage, timing, duration_days, hindi_instruction}), "
        "hindi_summary (Devanagari Hindi), hinglish_summary (Roman Hindi), precautions (array of short strings)."
    )

    ai_raw = None
    if image_bytes:
        ai_raw = _try_gemini_vision(prompt, image_bytes, mime_type)
    elif manual_text.strip():
        ai_raw = _try_gemini_text(prompt + f"\n\nPrescription text:\n{manual_text.strip()}")

    parsed = _extract_json(ai_raw) if ai_raw else None
    if parsed and parsed.get("medicines"):
        return {
            "mode": "gemini_live",
            "filename": filename,
            "diagnosis": parsed.get("diagnosis", "Extracted Prescription"),
            "duration_days": int(parsed.get("duration_days", 5)),
            "medicines": parsed.get("medicines", []),
            "hindi_summary": parsed.get("hindi_summary", ""),
            "hinglish_summary": parsed.get("hinglish_summary", ""),
            "precautions": parsed.get("precautions", []),
        }

    # Structured clinical sandbox response when GEMINI_API_KEY is not configured yet
    return {
        "mode": "clinical_sandbox",
        "filename": filename or "prescription-sample.jpg",
        "diagnosis": "Acute Gastritis & Mild Viral Fever (Demo Extraction)",
        "duration_days": 5,
        "medicines": [
            {
                "name": "Pan-40 (Pantoprazole 40mg)",
                "dosage": "1-0-0",
                "timing": "Before Breakfast",
                "duration_days": 5,
                "hindi_instruction": "सुबह नाश्ते से 30 मिनट पहले खाली पेट 1 गोली लें।",
            },
            {
                "name": "Dolo-650 (Paracetamol 650mg)",
                "dosage": "1-0-1",
                "timing": "After Food",
                "duration_days": 5,
                "hindi_instruction": "सुबह और रात के खाने के बाद 1 गोली लें (बुखार या दर्द होने पर)।",
            },
            {
                "name": "ORS Electrolyte Sachet",
                "dosage": "1-1-0",
                "timing": "After Meals",
                "duration_days": 3,
                "hindi_instruction": "एक पैकेट 1 लीटर साफ पानी में घोलकर दिन में थोड़ा-थोड़ा पिएं।",
            },
        ],
        "hindi_summary": (
            "आपकी पर्ची में 5 दिन का कोर्स लिखा गया है। Pan-40 सुबह नाश्ते से पहले खाली पेट 1 गोली लें। "
            "Dolo-650 सुबह और रात खाने के बाद 1 गोली लें। शरीर में पानी की कमी न होने देने के लिए ORS दिन में 2 बार घोलकर पिएं।"
        ),
        "hinglish_summary": (
            "Aapki parchi mein 5 din ka course likha hai. Pan-40 subah nashte se pehle khali pet 1 goli lein. "
            "Dolo-650 subah aur raat khane ke baad 1 goli lein. Paani ki kami na ho iske liye ORS din mein 2 baar gholkar piyein."
        ),
        "precautions": [
            "तीखा, तला हुआ और बाहरी खाना 5 दिन तक न खाएं।",
            "यदि चौथे दिन तक बुखार कम न हो तो डॉक्टर से दोबारा संपर्क करें।",
            "Live OCR ke liye backend/.env mein apna GEMINI_API_KEY add karein.",
        ],
    }


def suggest_disease_and_doctor(symptoms_text: str, clinic_id: str | None = None) -> dict[str, Any]:
    lower = symptoms_text.lower()
    sections = store.clinic_sections
    doctors = store.doctors
    if clinic_id:
        doctors = [d for d in doctors if d["clinic_id"] == clinic_id] or store.doctors

    category = "General / Internal Medicine"
    target_section_keyword = "general"
    urgency = "routine"

    if any(k in lower for k in ["knee", "joint", "back pain", "fracture", "bone", "spine", "ortho"]):
        category = "Musculoskeletal / Orthopedic Condition"
        target_section_keyword = "ortho"
        urgency = "routine"
    elif any(k in lower for k in ["rash", "itch", "skin", "eczema", "acne", "allergy", "hair", "fungal"]):
        category = "Dermatological / Skin Allergy"
        target_section_keyword = "dermat"
        urgency = "routine"
    elif any(k in lower for k in ["child", "baby", "kid", "toddler", "vaccine", "pediatric", "bachha"]):
        category = "Pediatric Care"
        target_section_keyword = "pediatric"
        urgency = "priority"
    elif any(k in lower for k in ["chest pain", "bp", "heart", "palpitation", "dizzy", "hypertension", "cardiac"]):
        category = "Cardiovascular / Blood Pressure Concern"
        target_section_keyword = "cardio"
        urgency = "urgent"
    elif any(k in lower for k in ["fever", "cough", "acidity", "stomach", "diabetes", "sugar", "migraine", "gastritis"]):
        category = "Acute Medical / Metabolic Condition"
        target_section_keyword = "general"
        urgency = "priority" if "102" in lower or "103" in lower or "high fever" in lower else "routine"

    matched_doctors = []
    for d in doctors:
        sec = store.get_section(d["section_id"])
        sec_name = (sec["section_name"] if sec else "").lower()
        spec = d["specialization"].lower()
        if target_section_keyword in sec_name or target_section_keyword in spec:
            matched_doctors.append(
                {
                    **d,
                    "section_name": sec["section_name"] if sec else "General",
                    "clinic_name": (store.get_clinic(d["clinic_id"]) or {}).get("name", ""),
                }
            )

    if not matched_doctors:
        fallback_doc = doctors[0]
        sec = store.get_section(fallback_doc["section_id"])
        matched_doctors.append(
            {
                **fallback_doc,
                "section_name": sec["section_name"] if sec else "General Medicine",
                "clinic_name": (store.get_clinic(fallback_doc["clinic_id"]) or {}).get("name", ""),
            }
        )

    prompt = (
        f"You are the Global AI Agent inside ArogyaAI. Patient describes: '{symptoms_text}'. "
        f"Probable category: {category}. Recommended specialist: {matched_doctors[0]['name']} ({matched_doctors[0]['specialization']}). "
        "Provide a concise 2-sentence clinical triage rationale and 1 practical precaution before visiting the clinic. Plain text only."
    )
    ai_text = _try_gemini_text(prompt)
    mode = "gemini_live" if ai_text else "clinical_sandbox"

    if not ai_text:
        ai_text = (
            f"Based on the reported symptoms, this aligns most closely with {category}. "
            f"We recommend booking {matched_doctors[0]['name']} ({matched_doctors[0]['section_name']}). "
            "If severe symptoms such as breathing difficulty, chest pain, or high persistent fever occur, seek urgent care immediately."
        )

    return {
        "mode": mode,
        "probable_category": category,
        "urgency": urgency,
        "recommended_section": matched_doctors[0]["section_name"],
        "rationale": ai_text,
        "recommended_doctors": matched_doctors,
    }


def handle_agent_chat(
    agent: str,
    message: str,
    doctor_id: str | None = None,
    patient_id: str | None = None,
) -> dict[str, Any]:
    lower = message.lower()

    if agent == "doctor":
        # Smart routing inside Doctor AI Agent
        if any(k in lower for k in ["approved", "banned", "safe", "india", "salt", "dolo", "pan-40", "nimesulide", "rofecoxib", "phenformin", "augmentin", "compliance"]):
            check = check_medicine_compliance(message)
            return {
                "agent": "doctor",
                "mode": check["mode"],
                "intent": "medicine_compliance",
                "reply": check["verdict_text"],
                "structured": check,
            }
        if any(k in lower for k in ["summary", "brief", "urgent", "morning", "today", "flag"]):
            target_doc = doctor_id or store.doctors[0]["id"]
            summary = generate_doctor_daily_summary(target_doc)
            return {
                "agent": "doctor",
                "mode": summary["mode"],
                "intent": "daily_summary",
                "reply": summary["briefing"],
                "structured": summary,
            }
        # Default Gemini or helpful clinical response
        ai_text = _try_gemini_text(
            f"You are the ArogyaAI Doctor AI Agent (clinical assistant for Indian doctors). "
            f"Answer clearly, concisely, and professionally without markdown spam:\n{message}"
        )
        return {
            "agent": "doctor",
            "mode": "gemini_live" if ai_text else "clinical_sandbox",
            "intent": "general_clinical",
            "reply": ai_text
            or (
                "I can help you with three core clinical workflows: (1) Daily patient report summaries and urgent flags, "
                "(2) Indian medicine compliance checks (e.g. ask 'Is Nimesulide + Paracetamol approved in India?'), "
                "and (3) Prescription photo-to-Hindi explanations using the Upload tab."
            ),
            "structured": None,
        }

    # Global AI Agent
    if any(k in lower for k in ["revenue", "payout", "pending", "paid", "finance", "settlement", "earning"]):
        total_earned = sum(p["total_earned"] for p in store.doctor_payments)
        total_paid = sum(p["amount_paid"] for p in store.doctor_payments)
        total_pending = sum(p["pending_amount"] for p in store.doctor_payments)
        return {
            "agent": "global",
            "mode": "live_store",
            "intent": "finance_overview",
            "reply": (
                f"Across {len(store.clinics)} clinics and {len(store.doctors)} doctors, total billed revenue is ₹{total_earned:,.0f}. "
                f"₹{total_paid:,.0f} has been settled and ₹{total_pending:,.0f} remains pending for payout."
            ),
            "structured": {
                "total_earned": total_earned,
                "total_paid": total_paid,
                "total_pending": total_pending,
                "doctors_count": len(store.doctors),
            },
        }

    if any(k in lower for k in ["symptom", "pain", "fever", "cough", "rash", "knee", "chest", "doctor", "suggest", "which section"]):
        suggestion = suggest_disease_and_doctor(message)
        return {
            "agent": "global",
            "mode": suggestion["mode"],
            "intent": "doctor_suggestion",
            "reply": suggestion["rationale"],
            "structured": suggestion,
        }

    ai_text = _try_gemini_text(
        f"You are the ArogyaAI Global AI Agent (multi-clinic coordinator for India). "
        f"Answer concisely and professionally:\n{message}"
    )
    return {
        "agent": "global",
        "mode": "gemini_live" if ai_text else "clinical_sandbox",
        "intent": "global_coordinator",
        "reply": ai_text
        or (
            "As the Global AI Coordinator, I can recommend the right clinic section and doctor from symptoms, "
            "summarize multi-clinic revenue and pending doctor payouts, and generate downloadable Smart PDF Medical Reports."
        ),
        "structured": None,
    }
