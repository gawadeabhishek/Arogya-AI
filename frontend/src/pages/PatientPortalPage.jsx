import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  FileSpreadsheet,
  FileText,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';

export function PatientPortalPage({ onRefreshCounts }) {
  const [patients, setPatients] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [clinics, setClinics] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [reports, setReports] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState('');

  const [form, setForm] = useState({
    fever: '98.6',
    pain_level: '2',
    bp: '',
    sugar_mgdl: '',
    cough: false,
    stomach_upset: false,
    medication_taken: true,
    notes: '',
  });

  const [newPatient, setNewPatient] = useState({
    name: '',
    age: 35,
    gender: 'Male',
    phone_whatsapp: '+91 ',
    blood_group: 'O+',
    primary_condition: '',
    clinic_id: '',
    assigned_doctor_id: '',
  });

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadBase = async () => {
    const [pts, docs, clns] = await Promise.all([
      api.getPatients(),
      api.getDoctors(),
      api.getClinics(),
    ]);
    setPatients(pts);
    setDoctors(docs);
    setClinics(clns);
    if (pts.length > 0 && !selectedId) setSelectedId(pts[0].id);
    if (clns.length > 0 && !newPatient.clinic_id) {
      const matchingDoc = docs.find((d) => d.clinic_id === clns[0].id);
      setNewPatient((prev) => ({
        ...prev,
        clinic_id: clns[0].id,
        assigned_doctor_id: matchingDoc?.id || docs[0]?.id || '',
      }));
    }
  };

  const loadPatientData = async (pid) => {
    if (!pid) return;
    const [reps, rxs] = await Promise.all([
      api.getDailyReports({ patient_id: pid }),
      api.getPrescriptions({ patient_id: pid }),
    ]);
    setReports(reps);
    setPrescriptions(rxs);
  };

  useEffect(() => {
    loadBase();
  }, []);

  useEffect(() => {
    if (selectedId) loadPatientData(selectedId);
  }, [selectedId]);

  const activePatient = patients.find((p) => p.id === selectedId);

  const speakHindi = (text) => {
    api.playHindiAudio(text);
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!activePatient) return;
    await api.createDailyReport({
      patient_id: activePatient.id,
      doctor_id: activePatient.assigned_doctor_id,
      symptoms: {
        fever: form.fever ? Number(form.fever) : null,
        pain_level: Number(form.pain_level),
        cough: form.cough,
        stomach_upset: form.stomach_upset,
        bp: form.bp || null,
        sugar_mgdl: form.sugar_mgdl ? Number(form.sugar_mgdl) : null,
        medication_taken: form.medication_taken,
        notes: form.notes,
        raw_symptoms: [
          form.cough ? 'Cough' : null,
          form.stomach_upset ? 'Stomach upset' : null,
          form.notes ? form.notes.slice(0, 48) : null,
        ].filter(Boolean),
      },
    });
    setForm((prev) => ({ ...prev, notes: '', bp: '', sugar_mgdl: '' }));
    notify('Daily health update submitted and routed to your doctor.');
    loadPatientData(activePatient.id);
    onRefreshCounts?.();
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    const created = await api.createPatient({
      ...newPatient,
      age: Number(newPatient.age),
    });
    setShowAddModal(false);
    setNewPatient((prev) => ({
      ...prev,
      name: '',
      phone_whatsapp: '+91 ',
      primary_condition: '',
    }));
    notify(`Patient ${created.name} registered (${created.uhid}).`);
    await loadBase();
    setSelectedId(created.id);
    onRefreshCounts?.();
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Patient Selector Header */}
      <Card>
        <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            >
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.uhid}
                </option>
              ))}
            </select>
            {activePatient && (
              <div className="text-xs text-slate-500">
                {activePatient.age} yrs, {activePatient.gender} · Blood {activePatient.blood_group} ·{' '}
                <span className="font-medium text-slate-700">{activePatient.doctor_name}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activePatient && (
              <>
                <a
                  href={api.getPatientPdfUrl(activePatient.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100 transition-colors"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  Download PDF
                </a>
                <a
                  href={api.getPatientCsvUrl(activePatient.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                  Download CSV
                </a>
              </>
            )}
            <Button variant="secondary" size="md" onClick={() => setShowAddModal(true)}>
              <UserPlus className="w-4 h-4" />
              New Patient
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Daily Health Update Form */}
        <Card className="lg:col-span-2 h-fit">
          <CardHeader
            title="Daily Health Check-in"
            subtitle="Auto-triaged for urgent symptoms and sent to your doctor"
          />
          <CardBody>
            <form onSubmit={handleSubmitReport} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Temp (°F)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={form.fever}
                    onChange={(e) => setForm({ ...form, fever: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pain (0–10)
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    value={form.pain_level}
                    onChange={(e) => setForm({ ...form, pain_level: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Blood Pressure
                  </label>
                  <input
                    placeholder="e.g. 124/80"
                    value={form.bp}
                    onChange={(e) => setForm({ ...form, bp: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Sugar (mg/dL)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 118"
                    value={form.sugar_mgdl}
                    onChange={(e) => setForm({ ...form, sugar_mgdl: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 py-1">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.cough}
                    onChange={(e) => setForm({ ...form, cough: e.target.checked })}
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                  />
                  Cough
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.stomach_upset}
                    onChange={(e) => setForm({ ...form, stomach_upset: e.target.checked })}
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                  />
                  Stomach upset
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.medication_taken}
                    onChange={(e) => setForm({ ...form, medication_taken: e.target.checked })}
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                  />
                  Took today&apos;s dose
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Symptoms / Notes
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Describe how you are feeling today..."
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <Button type="submit" className="w-full">
                <ClipboardCheck className="w-4 h-4" />
                Submit Daily Report
              </Button>
            </form>
          </CardBody>
        </Card>

        {/* Prescriptions & History */}
        <div className="lg:col-span-3 space-y-5">
          <Card>
            <CardHeader
              title="Prescriptions & Simple Hindi Explanation"
              subtitle="Audio readout available in Hindi directly in browser"
            />
            <CardBody className="space-y-4">
              {prescriptions.length === 0 ? (
                <p className="text-sm text-slate-500">No prescriptions recorded for this patient.</p>
              ) : (
                prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{rx.diagnosis}</div>
                        <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          Start: {rx.start_date} · Course: {rx.duration_days} days · {rx.doctor_name}
                        </div>
                      </div>
                      <Badge tone={rx.reminder_sent ? 'success' : 'brand'}>
                        {rx.reminder_sent ? 'Day-4 Sent' : 'Active Course'}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {rx.medicines.map((m, idx) => (
                        <div
                          key={idx}
                          className="bg-white rounded-lg border border-slate-200/70 px-3 py-2 text-xs"
                        >
                          <div className="font-semibold text-slate-900">{m.name}</div>
                          <div className="text-slate-500 mt-0.5 tabular-nums">
                            {m.dosage} · {m.timing}
                          </div>
                        </div>
                      ))}
                    </div>

                    {rx.hindi_explanation && (
                      <div className="rounded-lg bg-brand-50/80 border border-brand-200/70 p-3 flex items-start justify-between gap-3">
                        <p className="text-[13px] text-brand-900 hindi-text">
                          {rx.hindi_explanation}
                        </p>
                        <button
                          type="button"
                          onClick={() => speakHindi(rx.hindi_explanation)}
                          className="p-2 rounded-lg bg-white border border-brand-200 text-brand-700 hover:bg-brand-100 shrink-0"
                          title="Listen in Hindi"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Daily Health Report Timeline"
              subtitle="Submitted logs and automated AI triage notes"
            />
            <div className="divide-y divide-slate-100">
              {reports.length === 0 ? (
                <div className="p-6 text-sm text-slate-500">No daily reports submitted yet.</div>
              ) : (
                reports.map((rep) => (
                  <div key={rep.id} className="px-5 py-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <FileText className="w-4 h-4 text-slate-400" />
                        <span className="text-xs font-semibold text-slate-900 tabular-nums">
                          {rep.report_date}
                        </span>
                        <Badge
                          tone={
                            rep.severity === 'urgent'
                              ? 'danger'
                              : rep.severity === 'attention'
                              ? 'warning'
                              : 'success'
                          }
                          dot
                        >
                          {rep.severity}
                        </Badge>
                        {rep.source === 'whatsapp_day4' && (
                          <Badge tone="info">WhatsApp Reply</Badge>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {rep.symptoms_json?.fever ? `${rep.symptoms_json.fever}°F` : ''}
                        {rep.symptoms_json?.bp ? ` · BP ${rep.symptoms_json.bp}` : ''}
                        {rep.symptoms_json?.sugar_mgdl
                          ? ` · Sugar ${rep.symptoms_json.sugar_mgdl}`
                          : ''}
                      </span>
                    </div>
                    <p className="text-[13px] text-slate-700 leading-relaxed">
                      {rep.ai_summary}
                    </p>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Add Patient Modal */}
      <Modal
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
        title="Register New Patient"
        subtitle="Create a patient profile and assign a primary clinician"
      >
        <form onSubmit={handleAddPatient} className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              required
              placeholder="e.g. Sunita Deshpande"
              value={newPatient.name}
              onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Age</label>
              <input
                required
                type="number"
                min="0"
                max="120"
                value={newPatient.age}
                onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Gender</label>
              <select
                value={newPatient.gender}
                onChange={(e) => setNewPatient({ ...newPatient, gender: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Blood Group</label>
              <input
                value={newPatient.blood_group}
                onChange={(e) => setNewPatient({ ...newPatient, blood_group: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              WhatsApp Number
            </label>
            <input
              required
              value={newPatient.phone_whatsapp}
              onChange={(e) => setNewPatient({ ...newPatient, phone_whatsapp: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Clinic</label>
              <select
                value={newPatient.clinic_id}
                onChange={(e) => {
                  const cid = e.target.value;
                  const match = doctors.find((d) => d.clinic_id === cid);
                  setNewPatient({
                    ...newPatient,
                    clinic_id: cid,
                    assigned_doctor_id: match?.id || '',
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
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Assigned Doctor
              </label>
              <select
                value={newPatient.assigned_doctor_id}
                onChange={(e) =>
                  setNewPatient({ ...newPatient, assigned_doctor_id: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Primary Condition
            </label>
            <input
              required
              placeholder="e.g. Seasonal Fever"
              value={newPatient.primary_condition}
              onChange={(e) =>
                setNewPatient({ ...newPatient, primary_condition: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowAddModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Register Patient</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
