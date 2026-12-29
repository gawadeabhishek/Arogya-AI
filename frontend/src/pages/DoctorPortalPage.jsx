import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardPlus,
  FileDown,
  FileSpreadsheet,
  FileText,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';

export function DoctorPortalPage({ onRefreshCounts }) {
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [patients, setPatients] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [showRxModal, setShowRxModal] = useState(false);
  const [rxPatient, setRxPatient] = useState(null);
  const [toast, setToast] = useState('');

  const [rxForm, setRxForm] = useState({
    diagnosis: '',
    duration_days: 5,
    med_name: '',
    dosage: '1-0-1',
    timing: 'After Food',
    hindi_explanation: '',
  });

  useEffect(() => {
    (async () => {
      const docs = await api.getDoctors();
      setDoctors(docs);
      if (docs.length > 0) setSelectedDoctorId(docs[0].id);
    })();
  }, []);

  useEffect(() => {
    if (!selectedDoctorId) return;
    loadDoctorWorkspace(selectedDoctorId);
  }, [selectedDoctorId]);

  const loadDoctorWorkspace = async (docId) => {
    setLoadingSummary(true);
    try {
      const [pts, sum] = await Promise.all([
        api.getDoctorPatients(docId),
        api.getDoctorDailySummary(docId),
      ]);
      setPatients(pts);
      setSummary(sum);
    } finally {
      setLoadingSummary(false);
    }
  };

  const activeDoctor = doctors.find((d) => d.id === selectedDoctorId);

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    if (!rxPatient || !selectedDoctorId) return;
    await api.createPrescription({
      patient_id: rxPatient.id,
      doctor_id: selectedDoctorId,
      diagnosis: rxForm.diagnosis,
      duration_days: Number(rxForm.duration_days),
      medicines: [
        {
          name: rxForm.med_name,
          dosage: rxForm.dosage,
          timing: rxForm.timing,
          duration_days: Number(rxForm.duration_days),
          hindi_instruction: rxForm.hindi_explanation || undefined,
        },
      ],
      hindi_explanation: rxForm.hindi_explanation || undefined,
    });
    setShowRxModal(false);
    setRxForm({
      diagnosis: '',
      duration_days: 5,
      med_name: '',
      dosage: '1-0-1',
      timing: 'After Food',
      hindi_explanation: '',
    });
    setToast(`Prescription logged for ${rxPatient.name}. Day-4 reminder scheduled automatically.`);
    setTimeout(() => setToast(''), 3500);
    loadDoctorWorkspace(selectedDoctorId);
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

      {/* Doctor Profile Selector */}
      <Card>
        <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-brand-600 text-white flex items-center justify-center shrink-0">
              <Stethoscope className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-base font-bold text-slate-900">
                  {activeDoctor?.name || 'Select Clinician'}
                </h2>
                {activeDoctor && (
                  <Badge tone={activeDoctor.status === 'active' ? 'success' : 'warning'} dot>
                    {activeDoctor.status === 'active' ? 'On Duty' : 'On Leave'}
                  </Badge>
                )}
              </div>
              {activeDoctor && (
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeDoctor.qualification} · {activeDoctor.section_name} · {activeDoctor.clinic_name} · {activeDoctor.availability}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label className="text-xs font-medium text-slate-500 whitespace-nowrap">
              Switch Doctor:
            </label>
            <select
              value={selectedDoctorId}
              onChange={(e) => setSelectedDoctorId(e.target.value)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            >
              {doctors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.section_name})
                </option>
              ))}
            </select>
          </div>
        </CardBody>
      </Card>

      {/* AI Morning Briefing */}
      <Card className="border-brand-200/80 bg-gradient-to-br from-brand-50/50 via-white to-white">
        <CardHeader
          title={
            <span className="inline-flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-brand-600" />
              Doctor AI Agent — Daily Patient Summary
            </span>
          }
          subtitle="Synthesizes submitted daily health forms and surfaces urgent clinical flags"
          action={
            <div className="flex items-center gap-2">
              {summary?.mode && (
                <Badge tone={summary.mode === 'gemini_live' ? 'success' : 'neutral'}>
                  {summary.mode === 'gemini_live' ? 'Gemini Live' : 'Sandbox Summary'}
                </Badge>
              )}
              <Button
                variant="secondary"
                size="sm"
                loading={loadingSummary}
                onClick={() => loadDoctorWorkspace(selectedDoctorId)}
              >
                Refresh Briefing
              </Button>
            </div>
          }
        />
        <CardBody className="space-y-4">
          <p className="text-[14px] text-slate-700 leading-relaxed">
            {summary?.briefing || 'Analyzing daily patient logs...'}
          </p>

          {summary?.counts && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="rounded-lg bg-white border border-slate-200/70 px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">Assigned Patients</div>
                <div className="text-lg font-bold font-display text-slate-900 tabular-nums">
                  {summary.counts.assigned_patients}
                </div>
              </div>
              <div className="rounded-lg bg-white border border-slate-200/70 px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-slate-500">Reports Reviewed</div>
                <div className="text-lg font-bold font-display text-slate-900 tabular-nums">
                  {summary.counts.total_reports}
                </div>
              </div>
              <div className="rounded-lg bg-rose-50/70 border border-rose-200/70 px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-rose-700">Urgent Flags</div>
                <div className="text-lg font-bold font-display text-rose-800 tabular-nums">
                  {summary.counts.urgent}
                </div>
              </div>
              <div className="rounded-lg bg-amber-50/70 border border-amber-200/70 px-3.5 py-2.5">
                <div className="text-[11px] font-medium text-amber-800">Needs Attention</div>
                <div className="text-lg font-bold font-display text-amber-900 tabular-nums">
                  {summary.counts.attention}
                </div>
              </div>
            </div>
          )}

          {summary?.urgent_patients?.length > 0 && (
            <div className="rounded-lg bg-rose-50 border border-rose-200/80 p-3.5 space-y-2">
              <div className="text-xs font-semibold text-rose-800 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                Immediate Escalation Flags
              </div>
              {summary.urgent_patients.map((u) => (
                <div key={u.patient_id} className="text-xs text-rose-900 leading-relaxed">
                  <span className="font-semibold">{u.patient_name}</span> ({u.report_date}):{' '}
                  {u.summary}
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Assigned Patients Table */}
      <Card>
        <CardHeader
          title="Assigned Patients"
          subtitle="Click Log Prescription to start a new course tracked by the Day-4 WhatsApp Reminder Agent"
        />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-5 py-3">Patient</th>
                <th className="px-5 py-3">Primary Condition</th>
                <th className="px-5 py-3">Latest Daily Report</th>
                <th className="px-5 py-3">Severity</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {patients.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    No patients currently assigned to this doctor.
                  </td>
                </tr>
              ) : (
                patients.map((p) => {
                  const rep = p.latest_report;
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-500">
                          {p.uhid} · {p.age} yrs, {p.gender} · {p.blood_group}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">{p.primary_condition}</td>
                      <td className="px-5 py-3.5 max-w-xs">
                        {rep ? (
                          <div>
                            <div className="text-xs text-slate-700 line-clamp-2">
                              {rep.symptoms_json?.notes || rep.ai_summary}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums">
                              {rep.report_date}
                              {rep.symptoms_json?.fever ? ` · ${rep.symptoms_json.fever}°F` : ''}
                              {rep.symptoms_json?.bp ? ` · BP ${rep.symptoms_json.bp}` : ''}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">No log yet</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {rep ? (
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
                        ) : (
                          <Badge tone="neutral">Pending</Badge>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <a
                            href={api.getPatientPdfUrl(p.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1.5 rounded-lg border border-brand-200 bg-brand-50 text-brand-700 hover:bg-brand-100"
                          >
                            <FileDown className="w-3.5 h-3.5" />
                            PDF
                          </a>
                          <a
                            href={api.getPatientCsvUrl(p.id)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                            CSV
                          </a>
                          <Button
                            variant="subtle"
                            size="sm"
                            onClick={() => {
                              setRxPatient(p);
                              setRxForm((prev) => ({
                                ...prev,
                                diagnosis: p.primary_condition || '',
                              }));
                              setShowRxModal(true);
                            }}
                          >
                            <ClipboardPlus className="w-3.5 h-3.5" />
                            Prescribe
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Log Prescription Modal */}
      <Modal
        open={showRxModal}
        onClose={() => setShowRxModal(false)}
        title="Log New Prescription"
        subtitle={
          rxPatient
            ? `Patient: ${rxPatient.name} (${rxPatient.uhid}) · Auto-enrolls in Day-4 WhatsApp Reminder`
            : ''
        }
      >
        <form onSubmit={handleSavePrescription} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Diagnosis</label>
              <input
                required
                value={rxForm.diagnosis}
                onChange={(e) => setRxForm({ ...rxForm, diagnosis: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (days)
              </label>
              <input
                required
                type="number"
                min="2"
                max="90"
                value={rxForm.duration_days}
                onChange={(e) => setRxForm({ ...rxForm, duration_days: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Medicine Name</label>
            <input
              required
              placeholder="e.g. Pantoprazole 40mg (Pan-40)"
              value={rxForm.med_name}
              onChange={(e) => setRxForm({ ...rxForm, med_name: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Dosage</label>
              <select
                value={rxForm.dosage}
                onChange={(e) => setRxForm({ ...rxForm, dosage: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="1-0-0">1-0-0 (Morning)</option>
                <option value="0-0-1">0-0-1 (Night)</option>
                <option value="1-0-1">1-0-1 (Morning & Night)</option>
                <option value="1-1-1">1-1-1 (Thrice Daily)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Timing</label>
              <select
                value={rxForm.timing}
                onChange={(e) => setRxForm({ ...rxForm, timing: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
              >
                <option value="Before Breakfast">Before Breakfast</option>
                <option value="After Food">After Food</option>
                <option value="Before Food">Before Food</option>
                <option value="After Dinner">After Dinner</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Simple Hindi Explanation (Optional)
            </label>
            <textarea
              rows={2}
              placeholder="e.g. सुबह नाश्ते से पहले 1 गोली लें।"
              value={rxForm.hindi_explanation}
              onChange={(e) => setRxForm({ ...rxForm, hindi_explanation: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm hindi-text"
            />
          </div>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setShowRxModal(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <FileText className="w-4 h-4" />
              Save Prescription
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
