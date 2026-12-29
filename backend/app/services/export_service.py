"""
Separate PDF and CSV export generators for ArogyaAI.
Every dataset can be downloaded independently as a formatted PDF (ReportLab)
or a clean spreadsheet-ready CSV (UTF-8 with BOM for Excel compatibility).
"""

from __future__ import annotations

import csv
from datetime import date
from io import BytesIO, StringIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from app.services.reminder_service import scan_day4_reminders
from app.store import store

BRAND_TEAL = colors.HexColor("#0F6B5E")
SLATE_900 = colors.HexColor("#0F172A")
SLATE_600 = colors.HexColor("#475569")
SLATE_200 = colors.HexColor("#E2E8F0")


def _build_csv_bytes(headers: list[str], rows: list[list[Any]]) -> bytes:
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(headers)
    for row in rows:
        writer.writerow(["" if v is None else v for v in row])
    # UTF-8 with BOM so Microsoft Excel renders ₹ and Devanagari Hindi properly
    return ("\ufeff" + buf.getvalue()).encode("utf-8")


def _build_table_pdf(
    title: str,
    subtitle: str,
    headers: list[str],
    rows: list[list[str]],
    col_widths_mm: list[float] | None = None,
    use_landscape: bool = True,
) -> bytes:
    buffer = BytesIO()
    pagesize = landscape(A4) if use_landscape else A4
    doc = SimpleDocTemplate(
        buffer,
        pagesize=pagesize,
        leftMargin=14 * mm,
        rightMargin=14 * mm,
        topMargin=14 * mm,
        bottomMargin=14 * mm,
        title=f"ArogyaAI - {title}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "ExportTitle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=15,
        textColor=BRAND_TEAL,
        spaceAfter=2,
    )
    sub_style = ParagraphStyle(
        "ExportSub",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8.5,
        textColor=SLATE_600,
    )
    cell_style = ParagraphStyle(
        "ExportCell",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=7.8,
        leading=10.5,
        textColor=SLATE_900,
    )

    elements = [
        Paragraph(f"ArogyaAI — {title}", title_style),
        Paragraph(f"{subtitle}  ·  Generated on {date.today().isoformat()}", sub_style),
        Spacer(1, 3 * mm),
        HRFlowable(width="100%", thickness=1.2, color=BRAND_TEAL, spaceAfter=6),
    ]

    table_data = [headers]
    for r in rows:
        table_data.append([Paragraph(str(val or "—").replace("\n", "<br/>"), cell_style) for val in r])

    col_widths = [w * mm for w in col_widths_mm] if col_widths_mm else None
    tbl = Table(table_data, colWidths=col_widths, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), BRAND_TEAL),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, 0), 8),
                ("GRID", (0, 0), (-1, -1), 0.35, SLATE_200),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4.5),
                ("LEFTPADDING", (0, 0), (-1, -1), 5),
                ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ]
        )
    )
    elements.append(tbl)
    doc.build(elements)
    buffer.seek(0)
    return buffer.read()


# ---------- 1. Single Patient CSV ----------

def export_patient_csv(patient_id: str) -> bytes | None:
    patient = store.get_patient(patient_id)
    if not patient:
        return None
    doctor = store.get_doctor(patient["assigned_doctor_id"])
    clinic = store.get_clinic(patient["clinic_id"])

    reports = sorted(
        [r for r in store.daily_medical_reports if r["patient_id"] == patient_id],
        key=lambda x: x["report_date"],
        reverse=True,
    )
    prescriptions = sorted(
        [p for p in store.prescriptions if p["patient_id"] == patient_id],
        key=lambda x: x["start_date"],
        reverse=True,
    )

    headers = [
        "Record Type",
        "Patient Name",
        "UHID",
        "Doctor",
        "Clinic",
        "Date",
        "Severity / Status",
        "Details",
        "Summary / Dosage",
    ]
    rows: list[list[Any]] = [
        [
            "PROFILE",
            patient["name"],
            patient["uhid"],
            doctor["name"] if doctor else "",
            clinic["name"] if clinic else "",
            patient.get("created_at", ""),
            patient.get("blood_group", ""),
            f"{patient['age']} yrs, {patient['gender']} | {patient['phone_whatsapp']}",
            patient.get("primary_condition", ""),
        ]
    ]
    for rx in prescriptions:
        meds_txt = "; ".join(
            f"{m['name']} ({m.get('dosage', '')}, {m.get('timing', '')})" for m in rx.get("medicines", [])
        )
        rows.append(
            [
                "PRESCRIPTION",
                patient["name"],
                patient["uhid"],
                doctor["name"] if doctor else "",
                clinic["name"] if clinic else "",
                rx["start_date"],
                f"Day-4 Sent: {'Yes' if rx.get('reminder_sent') else 'No'}",
                f"{rx.get('diagnosis', '')} ({rx.get('duration_days', 5)} days)",
                meds_txt,
            ]
        )
    for rep in reports:
        s = rep.get("symptoms_json", {})
        vitals = f"Temp:{s.get('fever') or '-'} BP:{s.get('bp') or '-'} Sugar:{s.get('sugar_mgdl') or '-'} Pain:{s.get('pain_level', 0)}/10"
        rows.append(
            [
                "DAILY REPORT",
                patient["name"],
                patient["uhid"],
                doctor["name"] if doctor else "",
                clinic["name"] if clinic else "",
                rep["report_date"],
                rep["severity"].upper(),
                f"{vitals} | {s.get('notes', '')}",
                rep.get("ai_summary", ""),
            ]
        )
    return _build_csv_bytes(headers, rows)


# ---------- 2. Patients Directory ----------

def _patient_rows():
    headers = ["UHID", "Patient Name", "Age", "Gender", "Blood Group", "WhatsApp", "Condition", "Assigned Doctor", "Clinic"]
    rows = []
    for p in store.patients:
        doc = store.get_doctor(p["assigned_doctor_id"])
        cln = store.get_clinic(p["clinic_id"])
        rows.append([
            p["uhid"],
            p["name"],
            str(p["age"]),
            p["gender"],
            p.get("blood_group", ""),
            p["phone_whatsapp"],
            p.get("primary_condition", ""),
            doc["name"] if doc else "",
            cln["name"] if cln else "",
        ])
    return headers, rows


def export_patients_csv() -> bytes:
    h, r = _patient_rows()
    return _build_csv_bytes(h, r)


def export_patients_pdf() -> bytes:
    h, r = _patient_rows()
    return _build_table_pdf(
        "Patients Directory",
        f"Total registered patients: {len(r)}",
        h,
        r,
        col_widths_mm=[24, 30, 12, 16, 16, 30, 46, 38, 56],
        use_landscape=True,
    )


# ---------- 3. Doctor Payments & Settlements ----------

def _payment_rows():
    headers = ["Doctor", "Specialization", "Section", "Clinic", "Total Earned (INR)", "Paid (INR)", "Pending (INR)", "Status", "Last Settlement"]
    rows = []
    for pay in store.doctor_payments:
        doc = store.get_doctor(pay["doctor_id"])
        sec = store.get_section(doc["section_id"]) if doc else None
        cln = store.get_clinic(doc["clinic_id"]) if doc else None
        rows.append([
            doc["name"] if doc else pay["doctor_id"],
            doc["specialization"] if doc else "",
            sec["section_name"] if sec else "",
            cln["name"] if cln else "",
            f"{pay['total_earned']:.0f}",
            f"{pay['amount_paid']:.0f}",
            f"{pay['pending_amount']:.0f}",
            pay["status"].upper(),
            pay.get("last_settlement_date") or "—",
        ])
    return headers, rows


def export_payments_csv() -> bytes:
    h, r = _payment_rows()
    return _build_csv_bytes(h, r)


def export_payments_pdf() -> bytes:
    h, r = _payment_rows()
    return _build_table_pdf(
        "Doctor Payment & Settlement Ledger",
        f"Total doctor accounts: {len(r)}",
        h,
        r,
        col_widths_mm=[38, 34, 28, 52, 26, 24, 24, 20, 22],
        use_landscape=True,
    )


# ---------- 4. Daily Medical Reports ----------

def _report_rows(doctor_id: str | None = None):
    headers = ["Date", "Patient", "Doctor", "Severity", "Source", "Temp (F)", "BP", "Sugar", "Pain", "AI Clinical Summary"]
    reports = sorted(store.daily_medical_reports, key=lambda x: x["report_date"], reverse=True)
    if doctor_id:
        reports = [r for r in reports if r["doctor_id"] == doctor_id]
    rows = []
    for rep in reports:
        pat = store.get_patient(rep["patient_id"])
        doc = store.get_doctor(rep["doctor_id"])
        s = rep.get("symptoms_json", {})
        rows.append([
            rep["report_date"],
            pat["name"] if pat else rep["patient_id"],
            doc["name"] if doc else rep["doctor_id"],
            rep["severity"].upper(),
            rep.get("source", "patient_portal"),
            str(s.get("fever") or "—"),
            str(s.get("bp") or "—"),
            str(s.get("sugar_mgdl") or "—"),
            f"{s.get('pain_level', 0)}/10",
            rep.get("ai_summary", ""),
        ])
    return headers, rows


def export_reports_csv(doctor_id: str | None = None) -> bytes:
    h, r = _report_rows(doctor_id)
    return _build_csv_bytes(h, r)


def export_reports_pdf(doctor_id: str | None = None) -> bytes:
    h, r = _report_rows(doctor_id)
    return _build_table_pdf(
        "Daily Medical Reports",
        f"Total daily logs: {len(r)}",
        h,
        r,
        col_widths_mm=[20, 28, 32, 18, 22, 16, 18, 16, 14, 84],
        use_landscape=True,
    )


# ---------- 5. Day-4 WhatsApp Reminders ----------

def _reminder_rows():
    scan = scan_day4_reminders()
    headers = ["Patient", "WhatsApp", "Doctor", "Diagnosis", "Start Date", "Course Progress", "Due Today", "Sent", "Follow-up", "Patient Reply"]
    rows = []
    for item in scan["items"]:
        rows.append([
            item["patient_name"],
            item["phone_whatsapp"],
            item["doctor_name"],
            item["diagnosis"],
            item["start_date"],
            f"Day {item['current_day']} of {item['duration_days']}",
            "Yes" if item["is_due_today"] else "No",
            "Yes" if item["reminder_sent"] else "No",
            "Yes" if item["follow_up_requested"] else "No",
            item.get("patient_reply") or "—",
        ])
    return headers, rows


def export_reminders_csv() -> bytes:
    h, r = _reminder_rows()
    return _build_csv_bytes(h, r)


def export_reminders_pdf() -> bytes:
    h, r = _reminder_rows()
    return _build_table_pdf(
        "Day-4 WhatsApp Reminder Queue",
        f"Active courses monitored: {len(r)}",
        h,
        r,
        col_widths_mm=[28, 28, 32, 34, 20, 24, 16, 14, 18, 54],
        use_landscape=True,
    )
