<<<<<<< HEAD
# ArogyaAI — Smart Clinic Management & Dual-Agent Healthcare Platform

Full-stack web application built with **React.js + Tailwind CSS** (frontend) and **Python FastAPI + Google Gemini** (backend).

> **Database:** Integrated with **MongoDB** (`pymongo`) supporting both local MongoDB and MongoDB Atlas (`mongodb+srv://...`). Empty collections auto-seed with demo data on first startup. If MongoDB is temporarily offline, the API gracefully falls back to in-memory storage and reports the live status on `/api/health`.

## What's Included

- **Clinical Operations Overview** — Live KPIs, priority clinical attention queue, department patient load, revenue settlement ratio, and Day-4 WhatsApp check-ins due today.
- **Clinic & Admin Portal** — Clinic registration, clinic section management, doctor onboarding, and a full **Payment & Settlement Tracker** with payout recording.
- **Doctor Portal** — Doctor profile switcher, assigned patient table, **Doctor AI Agent** daily morning briefing with urgent flags, and prescription logging.
- **Patient Portal & Reports** — Daily health check-in form with automated severity triage, prescription history with **Hindi audio readout**, and **real downloadable Smart PDF Medical Reports** (generated via ReportLab).
- **Dual-Agent AI Workspace (Gemini)**
  - **Doctor AI Agent**: Daily report summarizer, **India Medicine Compliance Check (Yes/No)**, and **Prescription Photo-to-Hindi OCR**.
  - **Global AI Agent**: Disease category & specialist doctor recommendation, revenue & payout summaries, and interactive Dual-Agent chat console.
- **Automated Day-4 WhatsApp Reminder Workflow** — Evaluates `(today - start_date) == (duration_days - 1)`, previews personalized Hinglish recovery messages, triggers reminders, and logs patient replies directly back into the doctor's daily medical reports.

## Project Structure

```text
Arogya AI/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app & Swagger docs
│   │   ├── config.py            # Environment config (GEMINI_API_KEY)
│   │   ├── schemas.py           # Pydantic models
│   │   ├── store.py             # In-memory repository (no DB yet)
│   │   ├── routers/             # clinics, doctors, patients, payments, ai_agents, reminders
│   │   └── services/            # gemini_service, medicine_service, pdf_service, reminder_service
│   ├── requirements.txt
│   ├── .env.example
│   └── run.py
└── frontend/
    ├── src/
    │   ├── api/client.js        # API client for FastAPI
    │   ├── components/          # Layout, UI primitives, BrandLogo
    │   └── pages/               # Overview, ClinicsAdmin, DoctorPortal, PatientPortal, AiAssistant, Reminders
    └── package.json
```

## Quick Start

### 1. Start the FastAPI Backend (`http://localhost:8000`)

```powershell
cd backend
copy .env.example .env
# Optional: Add your GEMINI_API_KEY in backend\.env for live Gemini AI & Vision OCR.
# Without a key, all workflows still run smoothly using structured clinical sandbox mode.
.\.venv\Scripts\python.exe run.py
```

Interactive Swagger API docs will be live at `http://localhost:8000/docs`.

### 2. Start the React + Tailwind Frontend (`http://localhost:5173`)

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser. Vite automatically proxies `/api` requests to FastAPI on port `8000`.
=======
# Arogya-AI
>>>>>>> origin/main
