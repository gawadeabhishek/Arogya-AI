import React from 'react';
import {
  CalendarCheck2,
  ClipboardList,
  FileDown,
  FileSpreadsheet,
  IndianRupee,
  Users,
} from 'lucide-react';
import { api } from '../api/client';
import { Card, CardBody, CardHeader } from '../components/ui/Card';

export function ExportsPage({ user }) {
  const isAdmin = user?.role === 'admin';
  const isDoctor = user?.role === 'doctor';
  const isPatient = user?.role === 'patient';

  const datasets = [
    ...(isAdmin || isDoctor
      ? [
          {
            title: 'Daily Medical Reports',
            desc: 'All submitted health check-ins, vitals, severity flags, and AI clinical summaries.',
            icon: ClipboardList,
            pdfUrl: api.getReportsPdfUrl(isDoctor ? user.doctor_id : null),
            csvUrl: api.getReportsCsvUrl(isDoctor ? user.doctor_id : null),
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            title: 'Patients Directory',
            desc: 'Registered patient profiles, UHIDs, WhatsApp numbers, assigned doctors, and clinics.',
            icon: Users,
            pdfUrl: api.getPatientsPdfUrl(),
            csvUrl: api.getPatientsCsvUrl(),
          },
          {
            title: 'Doctor Payments & Settlements',
            desc: 'Total earned fees, settled amounts, pending balances, and payout statuses.',
            icon: IndianRupee,
            pdfUrl: api.getPaymentsPdfUrl(),
            csvUrl: api.getPaymentsCsvUrl(),
          },
        ]
      : []),
    ...(isAdmin || isDoctor
      ? [
          {
            title: 'Day-4 WhatsApp Reminder Queue',
            desc: 'Active medication courses, due statuses, sent timestamps, and patient replies.',
            icon: CalendarCheck2,
            pdfUrl: api.getRemindersPdfUrl(),
            csvUrl: api.getRemindersCsvUrl(),
          },
        ]
      : []),
    ...(isPatient && user?.patient_id
      ? [
          {
            title: 'My Medical Summary Report',
            desc: 'Your profile, active prescriptions, dosage instructions, and daily health logs.',
            icon: ClipboardList,
            pdfUrl: api.getPatientPdfUrl(user.patient_id),
            csvUrl: api.getPatientCsvUrl(user.patient_id),
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader
          title="Separate PDF & CSV Data Downloads"
          subtitle="Download every clinical and financial dataset independently as a formatted PDF or Excel-ready CSV"
        />
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {datasets.map((ds) => {
              const Icon = ds.icon;
              return (
                <div
                  key={ds.title}
                  className="p-5 rounded-xl border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-brand-50 text-brand-700 flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900">{ds.title}</h3>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{ds.desc}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200/70">
                    <a
                      href={ds.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-lg bg-brand-600 text-white hover:bg-brand-700 transition-colors"
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      Download PDF
                    </a>
                    <a
                      href={ds.csvUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-lg bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 transition-colors"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
                      Download CSV
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
