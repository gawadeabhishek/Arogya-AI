import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  IndianRupee,
  Layers,
  MapPin,
  Plus,
  Stethoscope,
} from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';

const formatINR = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(n || 0);

export function ClinicsAdminPage({ onRefreshCounts }) {
  const [subTab, setSubTab] = useState('payments');
  const [clinics, setClinics] = useState([]);
  const [sections, setSections] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [payments, setPayments] = useState({ summary: {}, ledger: [] });
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  // Modals
  const [showClinicModal, setShowClinicModal] = useState(false);
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [settleTarget, setSettleTarget] = useState(null);

  // Forms
  const [clinicForm, setClinicForm] = useState({
    name: '',
    address: '',
    city: '',
    registration_no: '',
    phone: '',
  });
  const [sectionForm, setSectionForm] = useState({
    clinic_id: '',
    section_name: '',
    floor_wing: 'Ground Floor',
    description: '',
  });
  const [doctorForm, setDoctorForm] = useState({
    clinic_id: '',
    section_id: '',
    name: '',
    specialization: '',
    qualification: 'MBBS, MD',
    experience_years: 8,
    consultation_fee: 700,
    phone: '',
  });
  const [settleForm, setSettleForm] = useState({
    amount: '',
    mode: 'NEFT',
    reference: '',
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3200);
  };

  const loadAll = async () => {
    try {
      setLoading(true);
      const [c, s, d, p] = await Promise.all([
        api.getClinics(),
        api.getSections(),
        api.getDoctors(),
        api.getPayments(),
      ]);
      setClinics(c);
      setSections(s);
      setDoctors(d);
      setPayments(p);
      if (c.length > 0 && !sectionForm.clinic_id) {
        setSectionForm((prev) => ({ ...prev, clinic_id: c[0].id }));
      }
      if (c.length > 0 && !doctorForm.clinic_id) {
        const firstSec = s.find((x) => x.clinic_id === c[0].id);
        setDoctorForm((prev) => ({
          ...prev,
          clinic_id: c[0].id,
          section_id: firstSec?.id || '',
        }));
      }
      onRefreshCounts?.();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateClinic = async (e) => {
    e.preventDefault();
    await api.createClinic(clinicForm);
    setShowClinicModal(false);
    setClinicForm({ name: '', address: '', city: '', registration_no: '', phone: '' });
    notify('Clinic registered successfully.');
    loadAll();
  };

  const handleCreateSection = async (e) => {
    e.preventDefault();
    await api.createSection(sectionForm);
    setSectionForm((prev) => ({ ...prev, section_name: '', description: '' }));
    notify('Clinic section added.');
    loadAll();
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    await api.createDoctor({
      ...doctorForm,
      experience_years: Number(doctorForm.experience_years),
      consultation_fee: Number(doctorForm.consultation_fee),
    });
    setShowDoctorModal(false);
    setDoctorForm((prev) => ({
      ...prev,
      name: '',
      specialization: '',
      phone: '',
    }));
    notify('Doctor onboarded and linked to payment ledger.');
    loadAll();
  };

  const handleSettle = async (e) => {
    e.preventDefault();
    if (!settleTarget) return;
    await api.settleDoctorPayment(settleTarget.doctor_id, {
      amount: Number(settleForm.amount),
      mode: settleForm.mode,
      reference: settleForm.reference || undefined,
    });
    notify(`Settled ${formatINR(Number(settleForm.amount))} for ${settleTarget.doctor_name}.`);
    setSettleTarget(null);
    setSettleForm({ amount: '', mode: 'NEFT', reference: '' });
    loadAll();
  };

  const tabs = [
    { id: 'payments', label: 'Payment & Settlement Tracker' },
    { id: 'clinics', label: 'Clinics & Sections' },
    { id: 'doctors', label: 'Doctor Directory' },
  ];

  const { summary, ledger } = payments;

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Sub-navigation + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex bg-white border border-slate-200/80 rounded-lg p-1 shadow-sm overflow-x-auto">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                subTab === t.id
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => setShowClinicModal(true)}>
            <Plus className="w-3.5 h-3.5" />
            Register Clinic
          </Button>
          <Button size="sm" onClick={() => setShowDoctorModal(true)}>
            <Plus className="w-3.5 h-3.5" />
            Onboard Doctor
          </Button>
        </div>
      </div>

      {/* Payments Tab */}
      {subTab === 'payments' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
              label="Total Doctors"
              value={summary.total_doctors || 0}
              meta={`${summary.settled_count || 0} fully settled`}
              icon={Stethoscope}
              accent="brand"
            />
            <StatCard
              label="Total Revenue"
              value={formatINR(summary.total_earned)}
              meta="Combined clinic billing"
              icon={IndianRupee}
            />
            <StatCard
              label="Paid Amounts"
              value={formatINR(summary.total_paid)}
              meta="Disbursed payouts"
              icon={CheckCircle2}
              accent="brand"
            />
            <StatCard
              label="Pending Balances"
              value={formatINR(summary.total_pending)}
              meta={`${(summary.pending_count || 0) + (summary.partial_count || 0)} doctors awaiting settlement`}
              icon={IndianRupee}
              accent="warning"
            />
          </div>

          <Card>
            <CardHeader
              title="Doctor Settlement Ledger"
              subtitle="Track consultation earnings, completed payouts, and pending dues"
              action={
                <div className="flex items-center gap-2">
                  <a
                    href={api.getPaymentsPdfUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
                  >
                    <FileDown className="w-3.5 h-3.5" />
                    PDF
                  </a>
                  <a
                    href={api.getPaymentsCsvUrl()}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                    CSV
                  </a>
                </div>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3">Doctor</th>
                    <th className="px-5 py-3">Clinic / Section</th>
                    <th className="px-5 py-3 text-right">Total Earned</th>
                    <th className="px-5 py-3 text-right">Paid</th>
                    <th className="px-5 py-3 text-right">Pending</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledger.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{row.doctor_name}</div>
                        <div className="text-xs text-slate-500">{row.specialization}</div>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-slate-700">{row.section_name}</div>
                        <div className="text-xs text-slate-400 truncate max-w-[180px]">{row.clinic_name}</div>
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums font-medium text-slate-800">
                        {formatINR(row.total_earned)}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums text-emerald-700 font-medium">
                        {formatINR(row.amount_paid)}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums font-semibold text-slate-900">
                        {formatINR(row.pending_amount)}
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          tone={
                            row.status === 'settled'
                              ? 'success'
                              : row.status === 'partial'
                              ? 'warning'
                              : 'danger'
                          }
                          dot
                        >
                          {row.status === 'settled'
                            ? 'Settled'
                            : row.status === 'partial'
                            ? 'Partial'
                            : 'Pending'}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {row.pending_amount > 0 ? (
                          <Button
                            variant="subtle"
                            size="sm"
                            onClick={() => {
                              setSettleTarget(row);
                              setSettleForm({
                                amount: String(row.pending_amount),
                                mode: 'NEFT',
                                reference: '',
                              });
                            }}
                          >
                            Settle Payout
                          </Button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            {row.last_settlement_date || 'Up to date'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* Clinics & Sections Tab */}
      {subTab === 'clinics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {clinics.map((clinic) => (
              <Card key={clinic.id}>
                <CardHeader
                  title={clinic.name}
                  subtitle={
                    <span className="inline-flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {clinic.address}, {clinic.city} · Reg: {clinic.registration_no}
                    </span>
                  }
                  action={
                    <Badge tone="brand">
                      {clinic.doctor_count} doctors · {clinic.patient_count} patients
                    </Badge>
                  }
                />
                <CardBody>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                    Active Sections ({clinic.section_count})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(clinic.sections || []).map((sec) => (
                      <div
                        key={sec.id}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200/70"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-medium text-slate-900">
                            {sec.section_name}
                          </span>
                          <span className="text-[11px] text-slate-500">{sec.floor_wing}</span>
                        </div>
                        {sec.description && (
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {sec.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>

          <Card className="h-fit">
            <CardHeader
              title="Add Clinic Section"
              subtitle="Create a new department such as ENT, Dental, or Cardiology"
            />
            <CardBody>
              <form onSubmit={handleCreateSection} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Clinic</label>
                  <select
                    required
                    value={sectionForm.clinic_id}
                    onChange={(e) => setSectionForm({ ...sectionForm, clinic_id: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  >
                    {clinics.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Section Name
                  </label>
                  <input
                    required
                    placeholder="e.g. ENT, Dental, Neurology"
                    value={sectionForm.section_name}
                    onChange={(e) =>
                      setSectionForm({ ...sectionForm, section_name: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Floor / Wing
                  </label>
                  <input
                    placeholder="e.g. Second Floor · Wing B"
                    value={sectionForm.floor_wing}
                    onChange={(e) => setSectionForm({ ...sectionForm, floor_wing: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Short department scope..."
                    value={sectionForm.description}
                    onChange={(e) =>
                      setSectionForm({ ...sectionForm, description: e.target.value })
                    }
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Layers className="w-4 h-4" />
                  Add Section
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      )}

      {/* Doctors Directory Tab */}
      {subTab === 'doctors' && (
        <Card>
          <CardHeader
            title="Onboarded Clinicians"
            subtitle="Active medical staff across all registered clinics"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3">Doctor</th>
                  <th className="px-5 py-3">Department</th>
                  <th className="px-5 py-3">Clinic</th>
                  <th className="px-5 py-3 text-right">Fee</th>
                  <th className="px-5 py-3 text-center">Patients</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {doctors.map((doc) => (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <div className="font-semibold text-slate-900">{doc.name}</div>
                      <div className="text-xs text-slate-500">
                        {doc.qualification} · {doc.reg_no}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="text-slate-800">{doc.section_name}</div>
                      <div className="text-xs text-slate-500">{doc.specialization}</div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{doc.clinic_name}</td>
                    <td className="px-5 py-3.5 text-right tabular-nums font-medium text-slate-800">
                      {formatINR(doc.consultation_fee)}
                    </td>
                    <td className="px-5 py-3.5 text-center tabular-nums text-slate-700">
                      {doc.patient_count}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge tone={doc.status === 'active' ? 'success' : 'warning'} dot>
                        {doc.status === 'active' ? 'Active' : 'On Leave'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Register Clinic Modal */}
      <Modal
        open={showClinicModal}
        onClose={() => setShowClinicModal(false)}
        title="Register New Clinic"
        subtitle="Add a clinic branch to the ArogyaAI workspace"
      >
        <form onSubmit={handleCreateClinic} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Clinic Name</label>
            <input
              required
              placeholder="e.g. Lifeline Polyclinic"
              value={clinicForm.name}
              onChange={(e) => setClinicForm({ ...clinicForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                required
                placeholder="e.g. Mumbai"
                value={clinicForm.city}
                onChange={(e) => setClinicForm({ ...clinicForm, city: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Registration No.
              </label>
              <input
                required
                placeholder="MH-MUM-2026-001"
                value={clinicForm.registration_no}
                onChange={(e) => setClinicForm({ ...clinicForm, registration_no: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
            <input
              required
              placeholder="Street address & locality"
              value={clinicForm.address}
              onChange={(e) => setClinicForm({ ...clinicForm, address: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input
              placeholder="+91 22 4000 0000"
              value={clinicForm.phone}
              onChange={(e) => setClinicForm({ ...clinicForm, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowClinicModal(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <Building2 className="w-4 h-4" />
              Save Clinic
            </Button>
          </div>
        </form>
      </Modal>

      {/* Onboard Doctor Modal */}
      <Modal
        open={showDoctorModal}
        onClose={() => setShowDoctorModal(false)}
        title="Onboard Doctor"
        subtitle="Assign clinician to a clinic section and initialize payment ledger"
      >
        <form onSubmit={handleCreateDoctor} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Clinic</label>
              <select
                required
                value={doctorForm.clinic_id}
                onChange={(e) => {
                  const cid = e.target.value;
                  const matching = sections.filter((s) => s.clinic_id === cid);
                  setDoctorForm({
                    ...doctorForm,
                    clinic_id: cid,
                    section_id: matching[0]?.id || '',
                  });
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {clinics.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Section</label>
              <select
                required
                value={doctorForm.section_id}
                onChange={(e) => setDoctorForm({ ...doctorForm, section_id: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {sections
                  .filter((s) => s.clinic_id === doctorForm.clinic_id)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.section_name}
                    </option>
                  ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              required
              placeholder="Dr. Vikram Shah"
              value={doctorForm.name}
              onChange={(e) => setDoctorForm({ ...doctorForm, name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Specialization
              </label>
              <input
                required
                placeholder="e.g. Internal Medicine"
                value={doctorForm.specialization}
                onChange={(e) =>
                  setDoctorForm({ ...doctorForm, specialization: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Consultation Fee (₹)
              </label>
              <input
                required
                type="number"
                min="0"
                value={doctorForm.consultation_fee}
                onChange={(e) =>
                  setDoctorForm({ ...doctorForm, consultation_fee: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowDoctorModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Doctor</Button>
          </div>
        </form>
      </Modal>

      {/* Settle Payout Modal */}
      <Modal
        open={Boolean(settleTarget)}
        onClose={() => setSettleTarget(null)}
        title="Record Payout Settlement"
        subtitle={
          settleTarget
            ? `${settleTarget.doctor_name} · Pending: ${formatINR(settleTarget.pending_amount)}`
            : ''
        }
      >
        <form onSubmit={handleSettle} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Settlement Amount (₹)
            </label>
            <input
              required
              type="number"
              min="1"
              max={settleTarget?.pending_amount || undefined}
              value={settleForm.amount}
              onChange={(e) => setSettleForm({ ...settleForm, amount: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
              <select
                value={settleForm.mode}
                onChange={(e) => setSettleForm({ ...settleForm, mode: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="NEFT">NEFT</option>
                <option value="RTGS">RTGS</option>
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Reference / UTR
              </label>
              <input
                placeholder="Auto-generated if blank"
                value={settleForm.reference}
                onChange={(e) => setSettleForm({ ...settleForm, reference: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setSettleTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Confirm Settlement</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
