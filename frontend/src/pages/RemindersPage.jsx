import React, { useEffect, useState } from 'react';
import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  FileDown,
  FileSpreadsheet,
  MessageCircle,
  RefreshCw,
  Send,
} from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { StatCard } from '../components/ui/StatCard';

export function RemindersPage({ onRefreshCounts }) {
  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [replyTarget, setReplyTarget] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [followUp, setFollowUp] = useState(true);

  const notify = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadScan = async () => {
    setLoading(true);
    try {
      const res = await api.scanReminders();
      setScan(res);
      onRefreshCounts?.();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadScan();
  }, []);

  const handleTrigger = async (rxId, name) => {
    await api.triggerReminder(rxId);
    notify(`Day-4 WhatsApp message queued/sent to ${name}.`);
    loadScan();
  };

  const handleLogReply = async (e) => {
    e.preventDefault();
    if (!replyTarget) return;
    await api.logReminderReply(replyTarget.prescription_id, {
      reply_text: replyText,
      follow_up_requested: followUp,
    });
    notify(`Patient reply logged back into ${replyTarget.doctor_name}'s daily medical report.`);
    setReplyTarget(null);
    setReplyText('');
    setFollowUp(true);
    loadScan();
  };

  return (
    <div className="space-y-5">
      {toast && (
        <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Active Courses"
          value={scan?.total_active_prescriptions ?? '—'}
          meta="Monitored every morning"
          icon={CalendarCheck2}
          accent="brand"
        />
        <StatCard
          label="Day-4 Due Today"
          value={scan?.due_today_count ?? '—'}
          meta="Ready to send WhatsApp"
          icon={Clock}
          accent="warning"
        />
        <StatCard
          label="Reminders Sent"
          value={scan?.sent_count ?? '—'}
          meta="Dispatched this cycle"
          icon={Send}
          accent="brand"
        />
        <StatCard
          label="Follow-ups Requested"
          value={scan?.follow_up_requested_count ?? '—'}
          meta="Escalated to doctor log"
          icon={MessageCircle}
          accent="danger"
        />
      </div>

      {/* Rule Banner */}
      <Card className="bg-slate-900 text-white border-slate-800">
        <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-brand-300">
              Automated Daily Scheduler Rule
            </div>
            <div className="text-sm font-mono text-slate-100">
              {scan?.rule_formula || '(today - start_date) == (duration_days - 1)'}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={api.getRemindersPdfUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 text-white border border-white/20 hover:bg-white/20 transition-colors"
            >
              <FileDown className="w-3.5 h-3.5" />
              Export PDF
            </a>
            <a
              href={api.getRemindersCsvUrl()}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white/10 text-white border border-white/20 hover:bg-white/20 transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export CSV
            </a>
            <Button variant="secondary" size="sm" loading={loading} onClick={loadScan}>
              <RefreshCw className="w-3.5 h-3.5" />
              Re-run Scanner
            </Button>
          </div>
        </CardBody>
      </Card>

      {/* Reminder Queue */}
      <div className="space-y-3.5">
        {(scan?.items || []).map((item) => (
          <Card key={item.prescription_id}>
            <CardBody className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center flex-wrap gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{item.patient_name}</h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {item.phone_whatsapp}
                    </span>
                    {item.is_due_today ? (
                      <Badge tone={item.reminder_sent ? 'success' : 'warning'} dot>
                        {item.reminder_sent
                          ? 'Day-4 Sent'
                          : `Day ${item.current_day} of ${item.duration_days} — Due Today`}
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        Day {item.current_day} of {item.duration_days}
                      </Badge>
                    )}
                    {item.follow_up_requested && (
                      <Badge tone="danger" dot>
                        Follow-up Requested
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {item.diagnosis} · Doctor: <span className="text-slate-700 font-medium">{item.doctor_name}</span> · Started {item.start_date}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!item.reminder_sent && (
                    <Button
                      size="sm"
                      onClick={() => handleTrigger(item.prescription_id, item.patient_name)}
                    >
                      <Send className="w-3.5 h-3.5" />
                      Send WhatsApp
                    </Button>
                  )}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setReplyTarget(item);
                      setReplyText(
                        item.patient_reply ||
                          'Haan, pehle se behtar hoon lekin refill chahiye.'
                      );
                    }}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    Log Patient Reply
                  </Button>
                </div>
              </div>

              {/* WhatsApp Message Preview */}
              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 p-3.5 text-sm text-emerald-950 leading-relaxed">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-emerald-700 mb-1">
                  Personalized WhatsApp Message Preview
                </div>
                &ldquo;{item.whatsapp_message}&rdquo;
              </div>

              {item.patient_reply && (
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700">
                  <span className="font-semibold text-slate-900">Logged Patient Reply:</span>{' '}
                  {item.patient_reply}
                </div>
              )}
            </CardBody>
          </Card>
        ))}
      </div>

      {/* Simulate / Log Reply Modal */}
      <Modal
        open={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title="Log WhatsApp Patient Reply"
        subtitle={
          replyTarget
            ? `Saves reply directly into ${replyTarget.doctor_name}'s daily medical reports`
            : ''
        }
      >
        <form onSubmit={handleLogReply} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Patient Reply Message
            </label>
            <textarea
              required
              rows={3}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={followUp}
              onChange={(e) => setFollowUp(e.target.checked)}
              className="rounded border-slate-300 text-brand-600 focus:ring-brand-600"
            />
            Patient requested refill or doctor follow-up
          </label>
          <div className="pt-2 flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setReplyTarget(null)}>
              Cancel
            </Button>
            <Button type="submit">Save to Daily Report</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
