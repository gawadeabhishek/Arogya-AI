import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarCheck2,
  IndianRupee,
  MessageSquareText,
  Stethoscope,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';

const formatINR = (num) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num || 0);

export function OverviewPage({ onNavigate, onRefreshCounts }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        const res = await api.getOverview();
        if (mounted) {
          setData(res);
          onRefreshCounts?.();
        }
      } catch (err) {
        if (mounted) setError(err.message);
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200/70" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 h-80 rounded-xl bg-slate-200/70" />
          <div className="h-80 rounded-xl bg-slate-200/70" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardBody className="flex flex-col items-start gap-3 py-8">
          <div className="flex items-center gap-2 text-rose-700 font-medium">
            <AlertCircle className="w-5 h-5" />
            Unable to connect to FastAPI backend
          </div>
          <p className="text-sm text-slate-600">{error || 'Backend returned no data.'}</p>
          <p className="text-xs text-slate-500">
            Ensure FastAPI is running on <code className="px-1.5 py-0.5 bg-slate-100 rounded">http://localhost:8000</code>.
          </p>
        </CardBody>
      </Card>
    );
  }

  const { kpis, urgent_queue, day4_reminders_due, department_load } = data;
  const maxDept = Math.max(1, ...department_load.map((d) => d.patients));

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Active Clinics & Doctors"
          value={`${kpis.active_doctors} / ${kpis.doctors}`}
          meta={`${kpis.clinics} clinics · ${kpis.sections} departments`}
          icon={Building2}
          accent="brand"
        />
        <StatCard
          label="Patients Under Care"
          value={kpis.patients}
          meta={`${kpis.urgent_cases} urgent clinical flag${kpis.urgent_cases === 1 ? '' : 's'} today`}
          icon={Users}
          accent={kpis.urgent_cases > 0 ? 'danger' : 'default'}
        />
        <StatCard
          label="Day-4 Follow-ups Due"
          value={kpis.day4_due}
          meta="Automated WhatsApp trigger rule"
          icon={CalendarCheck2}
          accent={kpis.day4_due > 0 ? 'warning' : 'brand'}
        />
        <StatCard
          label="Pending Doctor Payouts"
          value={formatINR(kpis.pending_payout)}
          meta={`${formatINR(kpis.amount_paid)} settled of ${formatINR(kpis.total_revenue)}`}
          icon={IndianRupee}
          accent="default"
        />
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Urgent Triage Queue */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Priority Clinical Attention Queue"
            subtitle="Daily patient reports flagged as urgent or requiring follow-up"
            action={
              <Button variant="secondary" size="sm" onClick={() => onNavigate('doctor')}>
                Open Doctor Portal
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            }
          />
          <div className="divide-y divide-slate-100">
            {urgent_queue.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                All daily patient check-ins are within normal thresholds.
              </div>
            ) : (
              urgent_queue.map((report) => (
                <div
                  key={report.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {report.patient_name}
                      </span>
                      <Badge tone={report.severity === 'urgent' ? 'danger' : 'warning'} dot>
                        {report.severity === 'urgent' ? 'Urgent' : 'Attention'}
                      </Badge>
                      <span className="text-xs text-slate-400">· {report.report_date}</span>
                    </div>
                    <p className="text-[13px] text-slate-600 leading-relaxed">
                      {report.ai_summary}
                    </p>
                    <div className="text-xs text-slate-500">
                      Assigned: <span className="font-medium text-slate-700">{report.doctor_name}</span>
                    </div>
                  </div>
                  <div className="shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => onNavigate('doctor')}>
                      Review
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Department Patient Load */}
        <Card>
          <CardHeader
            title="Patient Load by Section"
            subtitle="Distribution across active clinic departments"
          />
          <CardBody className="space-y-4">
            {department_load.map((dept) => {
              const pct = Math.max(8, Math.round((dept.patients / maxDept) * 100));
              return (
                <div key={dept.department} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700">{dept.department}</span>
                    <span className="text-slate-500 tabular-nums">
                      {dept.patients} patient{dept.patients === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}

            <div className="pt-4 mt-4 border-t border-slate-100 space-y-2.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Revenue Settlement Ratio
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-lg font-bold font-display text-slate-900 tabular-nums">
                  {kpis.total_revenue
                    ? `${Math.round((kpis.amount_paid / kpis.total_revenue) * 100)}%`
                    : '0%'}
                </span>
                <span className="text-xs text-slate-500">settled to doctors</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden flex">
                <div
                  className="h-full bg-emerald-600"
                  style={{
                    width: `${kpis.total_revenue ? (kpis.amount_paid / kpis.total_revenue) * 100 : 0}%`,
                  }}
                />
                <div
                  className="h-full bg-amber-400"
                  style={{
                    width: `${kpis.total_revenue ? (kpis.pending_payout / kpis.total_revenue) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </CardBody>
        </Card>
      </div>

      {/* Bottom Split: Day-4 Reminders + Quick Workspace Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Day-4 WhatsApp Check-ins Triggered Today"
            subtitle="Prescriptions matching (today − start_date) == (duration_days − 1)"
            action={
              <Button variant="secondary" size="sm" onClick={() => onNavigate('reminders')}>
                Manage Queue
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Diagnosis</th>
                  <th className="px-5 py-3">Course</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {day4_reminders_due.map((item) => (
                  <tr key={item.prescription_id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{item.patient_name}</div>
                      <div className="text-xs text-slate-500 tabular-nums">{item.phone_whatsapp}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{item.diagnosis}</td>
                    <td className="px-5 py-3 tabular-nums text-slate-700 font-medium">
                      Day {item.current_day} of {item.duration_days}
                    </td>
                    <td className="px-5 py-3">
                      {item.reminder_sent ? (
                        <Badge tone="success" dot>
                          {item.patient_reply ? 'Replied' : 'Sent'}
                        </Badge>
                      ) : (
                        <Badge tone="warning" dot>
                          Ready to send
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Core AI Workflows"
            subtitle="Jump straight into dual-agent tools"
          />
          <CardBody className="space-y-2.5">
            <button
              onClick={() => onNavigate('ai')}
              className="w-full p-3.5 rounded-lg border border-slate-200/80 hover:border-brand-300 hover:bg-brand-50/40 text-left transition-colors flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                <MessageSquareText className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Prescription to Hindi OCR</div>
                <div className="text-xs text-slate-500 mt-0.5">Upload photo for Hindi dosage explanation</div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('ai')}
              className="w-full p-3.5 rounded-lg border border-slate-200/80 hover:border-brand-300 hover:bg-brand-50/40 text-left transition-colors flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Stethoscope className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">India Medicine Compliance</div>
                <div className="text-xs text-slate-500 mt-0.5">Instant Yes/No check for approved & banned salts</div>
              </div>
            </button>

            <button
              onClick={() => onNavigate('patient')}
              className="w-full p-3.5 rounded-lg border border-slate-200/80 hover:border-brand-300 hover:bg-brand-50/40 text-left transition-colors flex items-start gap-3"
            >
              <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Smart PDF Medical Report</div>
                <div className="text-xs text-slate-500 mt-0.5">Export patient logs & prescriptions as PDF</div>
              </div>
            </button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
