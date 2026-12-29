from datetime import date
from uuid import uuid4
from fastapi import APIRouter, HTTPException
from app.schemas import PaymentSettlementRequest
from app.store import store

router = APIRouter(prefix="/api/payments", tags=["Payments & Settlements"])


@router.get("")
def list_payments():
    rows = []
    for p in store.doctor_payments:
        doc = store.get_doctor(p["doctor_id"])
        clinic = store.get_clinic(doc["clinic_id"]) if doc else None
        section = store.get_section(doc["section_id"]) if doc else None
        rows.append(
            {
                **p,
                "doctor_name": doc["name"] if doc else "Unknown Doctor",
                "specialization": doc["specialization"] if doc else "",
                "clinic_name": clinic["name"] if clinic else "",
                "section_name": section["section_name"] if section else "",
            }
        )

    summary = {
        "total_doctors": len(rows),
        "total_earned": sum(r["total_earned"] for r in rows),
        "total_paid": sum(r["amount_paid"] for r in rows),
        "total_pending": sum(r["pending_amount"] for r in rows),
        "settled_count": sum(1 for r in rows if r["status"] == "settled"),
        "partial_count": sum(1 for r in rows if r["status"] == "partial"),
        "pending_count": sum(1 for r in rows if r["status"] == "pending"),
    }
    return {"summary": summary, "ledger": rows}


@router.post("/{doctor_id}/settle")
def settle_doctor_payment(doctor_id: str, payload: PaymentSettlementRequest):
    payment = store.get_payment_for_doctor(doctor_id)
    if not payment:
        raise HTTPException(status_code=404, detail="Payment ledger not found for doctor")
    if payload.amount > payment["pending_amount"]:
        raise HTTPException(
            status_code=400,
            detail=f"Settlement amount exceeds pending balance of ₹{payment['pending_amount']:,.0f}",
        )

    payment["amount_paid"] += payload.amount
    payment["pending_amount"] = max(0, payment["total_earned"] - payment["amount_paid"])
    payment["last_settlement_date"] = date.today().isoformat()
    if payment["pending_amount"] == 0:
        payment["status"] = "settled"
    elif payment["amount_paid"] > 0:
        payment["status"] = "partial"
    else:
        payment["status"] = "pending"

    tx = {
        "date": date.today().isoformat(),
        "amount": payload.amount,
        "mode": payload.mode,
        "reference": payload.reference or f"UTR{uuid4().hex[:8].upper()}",
    }
    payment.setdefault("transactions", []).insert(0, tx)
    store.update_payment(payment)
    return {"payment": payment, "transaction": tx}
