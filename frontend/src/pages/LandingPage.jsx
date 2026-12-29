import React, { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  FileSpreadsheet,
  Languages,
  ShieldCheck,
  Stethoscope,
  Users,
  Volume2,
} from 'lucide-react';
import { BrandLogo } from '../components/icons/BrandLogo';
import { Button } from '../components/ui/Button';

const FEATURES = [
  {
    icon: Building2,
    title: 'Multi-Clinic & Settlement Control',
    desc: 'Manage multiple clinic branches, departments, doctor onboarding, and real-time consultation payout ledgers from one admin view.',
  },
  {
    icon: Stethoscope,
    title: 'Doctor AI Morning Briefings',
    desc: 'Automatically summarizes every submitted daily patient report and highlights urgent symptoms before morning OPD begins.',
  },
  {
    icon: Languages,
    title: 'Prescription-to-Hindi OCR & Audio',
    desc: 'Patients upload prescription photos and receive crystal-clear dosage schedules in simple Hindi text with MP3 voice playback.',
  },
  {
    icon: ShieldCheck,
    title: 'India Medicine Compliance (Yes/No)',
    desc: 'Instant verification against approved, Schedule H/H1 restricted, and CDSCO-prohibited FDC salts with dosage warnings.',
  },
  {
    icon: CalendarCheck2,
    title: 'Automated Day-4 Follow-ups',
    desc: 'Scheduled morning checks detect courses nearing completion and trigger personalized recovery and refill follow-ups.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Separate PDF & CSV Exports',
    desc: 'Download polished clinical summary PDFs for patients and spreadsheet-ready CSV ledgers for finance and clinic audits.',
  },
];

const ROLE_TABS = {
  admin: {
    label: 'Clinic Admin',
    title: 'Complete visibility across clinics, staff, and payouts.',
    points: [
      'Register clinics and configure departments like General Medicine, Ortho, Skin, and Pediatrics',
      'Onboard doctors with linked fee schedules and settlement ledgers',
      'Track total revenue, disbursed payouts, and pending doctor balances',
      'Export separate PDF and CSV reports for audits and accounting',
    ],
    stats: [
      { k: 'Clinics Managed', v: 'Multi-Branch' },
      { k: 'Settlement Status', v: 'Real-Time' },
      { k: 'Data Exports', v: 'PDF + CSV' },
    ],
  },
  doctor: {
    label: 'Doctor Portal',
    title: 'Faster morning triage with zero missed escalations.',
    points: [
      'AI-generated morning summary of all assigned patients and vitals',
      'Instant urgent flags for fever spikes, elevated BP, or missed doses',
      'Log structured prescriptions that auto-enroll in Day-4 reminders',
      'Verify Indian drug compliance and prohibited FDCs in seconds',
    ],
    stats: [
      { k: 'Triage Flagging', v: 'Automated' },
      { k: 'Compliance Check', v: 'CDSCO Ref' },
      { k: 'Rx Tracking', v: 'Day-by-Day' },
    ],
  },
  patient: {
    label: 'Patient Portal',
    title: 'Clear medication guidance in the language patients trust.',
    points: [
      'Submit quick daily health check-ins with temperature, BP, sugar, and notes',
      'Read handwritten prescriptions explained in simple, plain Hindi',
      'Listen to Hindi audio dosage instructions with one tap',
      'Download personal Smart Medical Summary reports in PDF or CSV',
    ],
    stats: [
      { k: 'Language Support', v: 'Hindi + EN' },
      { k: 'Audio Readout', v: 'Included' },
      { k: 'Report Access', v: 'Instant' },
    ],
  },
};

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Prescription Logged',
    desc: 'Doctor saves medicines, dosage (1-0-1), start date, and course duration (e.g. 5 days).',
  },
  {
    step: '02',
    title: 'Daily Scheduler Scan',
    desc: 'Every morning at 09:00 AM, APScheduler checks all active courses hitting Day 4.',
  },
  {
    step: '03',
    title: 'Personalized Check-in',
    desc: 'Patient receives a tailored Hindi/Hinglish recovery check and refill prompt on WhatsApp.',
  },
  {
    step: '04',
    title: 'Synced to Doctor Log',
    desc: 'Patient replies log straight back into the doctor’s daily report with automatic severity triage.',
  },
];

export function LandingPage({ onOpenAuth }) {
  const [activeRole, setActiveRole] = useState('admin');
  const currentRole = ROLE_TABS[activeRole];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={30} />
            <span className="text-[17px] font-bold font-display tracking-tight text-slate-900">
              ArogyaAI
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-[13.5px] font-medium text-slate-600">
            <a href="#features" className="hover:text-slate-900 transition-colors">
              Features
            </a>
            <a href="#portals" className="hover:text-slate-900 transition-colors">
              Portals
            </a>
            <a href="#workflow" className="hover:text-slate-900 transition-colors">
              Day-4 Workflow
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => onOpenAuth('login')}>
              Sign In
            </Button>
            <Button size="sm" onClick={() => onOpenAuth('register')}>
              Get Started
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-100 bg-gradient-to-b from-brand-50/50 via-white to-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-50 border border-brand-200/80 text-brand-800 text-xs font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-brand-600" />
              Built for Indian Multispeciality Clinics
            </div>

            <h1 className="text-4xl sm:text-[46px] font-bold font-display tracking-tight text-slate-900 leading-[1.12]">
              Clinical operations, Hindi prescriptions, and follow-ups in one calm workspace.
            </h1>

            <p className="text-[16px] text-slate-600 leading-relaxed max-w-xl">
              ArogyaAI connects clinic administrators, doctors, and patients through role-protected
              portals, daily symptom triage, CDSCO medicine compliance checks, and automated Day-4
              recovery follow-ups.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button size="lg" onClick={() => onOpenAuth('login')}>
                Sign In to Workspace
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="secondary" size="lg" onClick={() => onOpenAuth('register')}>
                Create Patient Account
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" />
                JWT Role-Based Access
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" />
                MongoDB Ready
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-brand-600" />
                PDF &amp; CSV Exports
              </span>
            </div>
          </div>

          {/* Right Product Snapshot Mock */}
          <div className="lg:col-span-6">
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-elevated overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-300" />
                  <span className="text-[11px] font-medium text-slate-500 ml-2">
                    Doctor AI Morning Briefing
                  </span>
                </div>
                <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                  Live Triage
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-lg border border-slate-200/80 p-3 bg-slate-50/50">
                    <div className="text-[10.5px] font-medium text-slate-500">Assigned</div>
                    <div className="text-xl font-bold font-display text-slate-900 tabular-nums mt-0.5">
                      42
                    </div>
                  </div>
                  <div className="rounded-lg border border-rose-200/80 p-3 bg-rose-50/60">
                    <div className="text-[10.5px] font-medium text-rose-700">Urgent Flags</div>
                    <div className="text-xl font-bold font-display text-rose-800 tabular-nums mt-0.5">
                      2
                    </div>
                  </div>
                  <div className="rounded-lg border border-amber-200/80 p-3 bg-amber-50/60">
                    <div className="text-[10.5px] font-medium text-amber-800">Day-4 Due</div>
                    <div className="text-xl font-bold font-display text-amber-900 tabular-nums mt-0.5">
                      7
                    </div>
                  </div>
                </div>

                {/* Sample Hindi Explanation Preview */}
                <div className="rounded-xl border border-brand-200/80 bg-brand-50/60 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-brand-800 uppercase tracking-wide">
                      Hindi Prescription Explanation
                    </span>
                    <Volume2 className="w-4 h-4 text-brand-700" />
                  </div>
                  <p className="text-[13px] text-brand-950 hindi-text leading-relaxed">
                    सुबह नाश्ते से 30 मिनट पहले Pan-40 की 1 गोली लें। Dolo-650 खाने के बाद सुबह और रात 1 गोली लें।
                  </p>
                </div>

                {/* Sample Compliance Result */}
                <div className="rounded-xl border border-slate-200/80 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      India Medicine Compliance Check
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Pantoprazole 40mg · Schedule H Verified
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Approved: Yes
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-20">
        <div className="max-w-2xl mb-12 space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Platform Capabilities
          </div>
          <h2 className="text-3xl font-bold font-display text-slate-900 tracking-tight">
            Everything a modern clinic needs — without the bloat.
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Designed around real Indian outpatient workflows, prescription adherence gaps, and
            multi-doctor payout reconciliation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="p-6 rounded-xl border border-slate-200/80 bg-white shadow-card hover:border-brand-200 transition-colors space-y-3"
              >
                <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-[15px] font-semibold text-slate-900">{f.title}</h3>
                <p className="text-[13px] text-slate-600 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Role-Based Portals Preview */}
      <section id="portals" className="bg-slate-50/80 border-y border-slate-200/70 py-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                Role-Protected Workspaces
              </div>
              <h2 className="text-3xl font-bold font-display text-slate-900 tracking-tight">
                Dedicated portals for every role.
              </h2>
            </div>

            <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1 shadow-sm self-start">
              {Object.entries(ROLE_TABS).map(([key, tab]) => (
                <button
                  key={key}
                  onClick={() => setActiveRole(key)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                    activeRole === key
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-card p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <h3 className="text-2xl font-bold font-display text-slate-900">
                {currentRole.title}
              </h3>
              <ul className="space-y-3">
                {currentRole.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2">
                <Button onClick={() => onOpenAuth('login')}>
                  Open {currentRole.label}
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              {currentRole.stats.map((s) => (
                <div
                  key={s.k}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between"
                >
                  <span className="text-xs font-medium text-slate-500">{s.k}</span>
                  <span className="text-sm font-bold font-display text-brand-800">{s.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Day-4 Workflow */}
      <section id="workflow" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-12">
        <div className="max-w-2xl space-y-2.5">
          <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Adherence Engine
          </div>
          <h2 className="text-3xl font-bold font-display text-slate-900 tracking-tight">
            Automated Day-4 recovery &amp; refill workflow.
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((w) => (
            <div
              key={w.step}
              className="p-5 rounded-xl border border-slate-200/80 bg-white space-y-3"
            >
              <div className="text-xs font-bold text-brand-700 font-display tabular-nums">
                STEP {w.step}
              </div>
              <h3 className="text-sm font-semibold text-slate-900">{w.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{w.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20">
        <div className="rounded-2xl bg-brand-900 text-white px-7 py-12 sm:px-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight">
              Ready to run your clinics on ArogyaAI?
            </h2>
            <p className="text-sm text-brand-100/90 leading-relaxed">
              Sign in to your Admin, Doctor, or Patient portal, or create a new patient account in
              under a minute.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => onOpenAuth('login')}
              className="bg-white text-brand-900 border-white hover:bg-brand-50"
            >
              Sign In
            </Button>
            <Button
              size="lg"
              onClick={() => onOpenAuth('register')}
              className="bg-brand-600 hover:bg-brand-500 border-brand-500"
            >
              Create Account
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 py-8">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <BrandLogo size={20} />
            <span className="font-semibold text-slate-800">ArogyaAI</span>
            <span>· Smart Clinic &amp; Dual-Agent Healthcare Platform</span>
          </div>
          <div className="flex items-center gap-5">
            <button onClick={() => onOpenAuth('login')} className="hover:text-slate-900">
              Sign In
            </button>
            <button onClick={() => onOpenAuth('register')} className="hover:text-slate-900">
              Patient Register
            </button>
            <span>© {new Date().getFullYear()} ArogyaAI</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
