from __future__ import annotations

from datetime import date
from io import BytesIO
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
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
from app.store import store


BRAND_TEAL = colors.HexColor("#0F6B5E")
BRAND_TEAL_LIGHT = colors.HexColor("#ECF5F3")
SLATE_900 = colors.HexColor("#0F172A")
SLATE_600 = colors.HexColor("#475569")
SLATE_200 = colors.HexColor("#E2E8F0")
AMBER_BG = colors.HexColor("#FEF3C7")
ROSE_BG = colors.HexColor("#FEE2E2")


def generate_patient_medical_pdf(patient_id: str) -> bytes | None:
    patient = store.get_patient(patient_id)
    if not patient:
        return None

    doctor = store.get_doctor(patient["assigned_doctor_id"])
    clinic = store.get_clinic(patient["clinic_id"])
    section = store.get_section(doctor["section_id"]) if doctor else None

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

    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        rightMargin=18 * mm,
        leftMargin=18 * mm,
        topMargin=16 * mm,
        bottomMargin=16 * mm,
        title=f"ArogyaAI Medical Report - {patient['name']}",
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        "TitleStyle",
        parent=styles["Heading1"],
        fontName="Helvetica-Bold",
        fontSize=19,
        textColor=BRAND_TEAL,
        spaceAfter=2,
    )
    sub_style = ParagraphStyle(
        "SubStyle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        textColor=SLATE_600,
    )
    section_heading = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        fontName="Helvetica-Bold",
        fontSize=11,
        textColor=SLATE_900,
        spaceBefore=12,
        spaceAfter=5,
    )
    body_style = ParagraphStyle(
        "BodyStyle",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=9,
        leading=13,
        textColor=SLATE_900,
    )
    small_muted = ParagraphStyle(
        "SmallMuted",
        parent=styles["Normal"],
        fontName="Helvetica",
        fontSize=8,
        leading=11,
        textColor=SLATE_600,
    )

    elements = []

    # Header band
    header_data = [
        [
            Paragraph("ArogyaAI", title_style),
            Paragraph(
                f"<b>CLINICAL SUMMARY REPORT</b><br/>Generated: {date.today().isoformat()}<br/>UHID: {patient['uhid']}",
                ParagraphStyle("RightSub", parent=sub_style, alignment=2, leading=12),
            ),
        ],
        [
            Paragraph(
                f"{clinic['name'] if clinic else 'Arogya Care Clinic'} · {clinic['city'] if clinic else ''} · Reg: {clinic['registration_no'] if clinic else ''}",
                sub_style,
            ),
            Paragraph("", sub_style),
        ],
    ]
    header_table = Table(header_data, colWidths=[110 * mm, 64 * mm])
    header_table.setStyle(
        TableStyle(
            [
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("SPAN", (0, 1), (1, 1)),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2),
                ("TOPPADDING", (0, 0), (-1, -1), 0),
                ("LEFTPADDING", (0, 0), (-1, -1), 0),
                ("RIGHTPADDING", (0, 0), (-1, -1), 0),
            ]
        )
    )
    elements.append(header_table)
    elements.append(Spacer(1, 3 * mm))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=BRAND_TEAL, spaceAfter=6))

    # Patient & Doctor Summary Card
    info_data = [
        [
            Paragraph("<b>PATIENT DETAILS</b>", small_muted),
            Paragraph("<b>ASSIGNED CLINICIAN</b>", small_muted),
        ],
        [
            Paragraph(
                f"<b>{patient['name']}</b> ({patient['age']} yrs, {patient['gender']})<br/>"
                f"Blood Group: {patient.get('blood_group', '—')}<br/>"
                f"WhatsApp: {patient['phone_whatsapp']}<br/>"
                f"Primary Condition: {patient.get('primary_condition', 'General')}",
                body_style,
            ),
            Paragraph(
                f"<b>{doctor['name'] if doctor else '—'}</b><br/>"
                f"{doctor['qualification'] if doctor else ''}<br/>"
                f"Department: {section['section_name'] if section else 'General'}<br/>"
                f"Reg No: {doctor['reg_no'] if doctor else '—'}",
                body_style,
            ),
        ],
    ]
    info_table = Table(info_data, colWidths=[87 * mm, 87 * mm])
    info_table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), BRAND_TEAL_LIGHT),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#BFE0DA")),
                ("INNERGRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#D5EBE7")),
                ("LEFTPADDING", (0, 0), (-1, -1), 10),
                ("RIGHTPADDING", (0, 0), (-1, -1), 10),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ]
        )
    )
    elements.append(info_table)

    # Prescriptions section
    elements.append(Paragraph("Active & Recent Prescriptions", section_heading))
    if prescriptions:
        rx_rows = [["Medicine", "Dosage", "Timing", "Duration", "Course Start"]]
        for rx in prescriptions:
            for med in rx.get("medicines", []):
                rx_rows.append(
                    [
                        Paragraph(f"<b>{med['name']}</b><br/><font size=7 color='#64748B'>{med.get('generic_salt') or ''}</font>", body_style),
                        med.get("dosage", "—"),
                        med.get("timing", "—"),
                        f"{med.get('duration_days', rx['duration_days'])} days",
                        rx["start_date"],
                    ]
                )
        rx_table = Table(rx_rows, colWidths=[64 * mm, 24 * mm, 32 * mm, 26 * mm, 28 * mm], repeatRows=1)
        rx_table.setStyle(
            TableStyle(
                [
                    ("BACKGROUND", (0, 0), (-1, 0), BRAND_TEAL),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, 0), 8.5),
                    ("FONTSIZE", (0, 1), (-1, -1), 8.5),
                    ("GRID", (0, 0), (-1, -1), 0.4, SLATE_200),
                    ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                    ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
                    ("TOPPADDING", (0, 0), (-1, -1), 5),
                    ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                ]
            )
        )
        elements.append(rx_table)
    else:
        elements.append(Paragraph("No prescriptions logged for this patient.", small_muted))

    # Daily Medical Reports section
    elements.append(Paragraph("Daily Health Logs & AI Clinical Summaries", section_heading))
    if reports:
        rep_rows = [["Date", "Severity", "Vitals / Notes", "AI Clinical Summary"]]
        for rep in reports[:10]:
            s = rep.get("symptoms_json", {})
            vitals_parts = []
            if s.get("fever"):
                vitals_parts.append(f"Temp: {s['fever']}°F")
            if s.get("bp"):
                vitals_parts.append(f"BP: {s['bp']}")
            if s.get("sugar_mgdl"):
                vitals_parts.append(f"Sugar: {s['sugar_mgdl']} mg/dL")
            if s.get("pain_level") is not None:
                vitals_parts.append(f"Pain: {s['pain_level']}/10")
            vitals_str = " · ".join(vitals_parts) if vitals_parts else "—"
            note_str = s.get("notes", "")
            rep_rows.append(
                [
                    rep["report_date"],
                    rep["severity"].upper(),
                    Paragraph(f"{vitals_str}<br/><font size=7.5 color='#475569'>{note_str}</font>", body_style),
                    Paragraph(rep.get("ai_summary", ""), body_style),
                ]
            )
        rep_table = Table(rep_rows, colWidths=[22 * mm, 22 * mm, 60 * mm, 70 * mm], repeatRows=1)
        style_cmds = [
            ("BACKGROUND", (0, 0), (-1, 0), SLATE_900),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, 0), 8.5),
            ("FONTSIZE", (0, 1), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.4, SLATE_200),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]
        for idx, rep in enumerate(reports[:10], start=1):
            if rep["severity"] == "urgent":
                style_cmds.append(("BACKGROUND", (1, idx), (1, idx), ROSE_BG))
            elif rep["severity"] == "attention":
                style_cmds.append(("BACKGROUND", (1, idx), (1, idx), AMBER_BG))
        rep_table.setStyle(TableStyle(style_cmds))
        elements.append(rep_table)
    else:
        elements.append(Paragraph("No daily medical reports submitted yet.", small_muted))

    elements.append(Spacer(1, 10 * mm))
    elements.append(HRFlowable(width="100%", thickness=0.5, color=SLATE_200, spaceAfter=4))
    elements.append(
        Paragraph(
            "Disclaimer: This Smart Medical Report is compiled by the ArogyaAI Global Agent from patient logs and clinician records. "
            "It is intended to support clinical decision-making and does not replace direct physician evaluation.",
            small_muted,
        )
    )

    doc.build(elements)
    buffer.seek(0)
    return buffer.read()
