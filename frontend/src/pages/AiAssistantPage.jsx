import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Compass,
  ImagePlus,
  Pill,
  Send,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { api } from '../api/client';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardHeader } from '../components/ui/Card';

const QUICK_MEDS = [
  'Dolo-650',
  'Pan-40',
  'Augmentin 625',
  'Nimesulide + Paracetamol',
  'Rofecoxib',
  'Phenformin',
];

export function AiAssistantPage() {
  const [tab, setTab] = useState('compliance');

  // Compliance Checker
  const [medQuery, setMedQuery] = useState('');
  const [medResult, setMedResult] = useState(null);
  const [medCatalog, setMedCatalog] = useState([]);
  const [checkingMed, setCheckingMed] = useState(false);

  // Prescription Photo -> Hindi Explainer
  const [rxFile, setRxFile] = useState(null);
  const [rxPreview, setRxPreview] = useState('');
  const [rxManualText, setRxManualText] = useState('');
  const [rxResult, setRxResult] = useState(null);
  const [explainingRx, setExplainingRx] = useState(false);

  // Global Agent: Disease -> Doctor Recommendation
  const [symptomsInput, setSymptomsInput] = useState('');
  const [suggestion, setSuggestion] = useState(null);
  const [suggesting, setSuggesting] = useState(false);

  // Dual-Agent Chat
  const [chatAgent, setChatAgent] = useState('doctor');
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      agent: 'doctor',
      text: 'Doctor AI Agent ready. Ask about Indian medicine approval (Yes/No), request a morning patient summary, or switch to the Global AI Agent for department routing and revenue overview.',
    },
  ]);
  const [sendingChat, setSendingChat] = useState(false);

  useEffect(() => {
    api.getIndianMedicines().then(setMedCatalog).catch(() => {});
  }, []);

  const speakHindi = (text) => {
    if (!text) return;
    api.playHindiAudio(text);
  };

  const runMedCheck = async (queryText) => {
    const q = (queryText ?? medQuery).trim();
    if (!q) return;
    setMedQuery(q);
    setCheckingMed(true);
    try {
      const res = await api.checkMedicineCompliance(q);
      setMedResult(res);
    } finally {
      setCheckingMed(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRxFile(file);
    setRxPreview(URL.createObjectURL(file));
  };

  const handleExplainRx = async (e) => {
    e.preventDefault();
    setExplainingRx(true);
    try {
      const fd = new FormData();
      if (rxFile) fd.append('file', rxFile);
      if (rxManualText.trim()) fd.append('manual_text', rxManualText.trim());
      const res = await api.explainPrescription(fd);
      setRxResult(res);
    } finally {
      setExplainingRx(false);
    }
  };

  const handleDiseaseSuggest = async (e) => {
    e.preventDefault();
    if (!symptomsInput.trim()) return;
    setSuggesting(true);
    try {
      const res = await api.suggestDiseaseAndDoctor(symptomsInput.trim());
      setSuggestion(res);
    } finally {
      setSuggesting(false);
    }
  };

  const handleSendChat = async (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    setMessages((prev) => [...prev, { role: 'user', agent: chatAgent, text }]);
    setSendingChat(true);
    try {
      const res = await api.sendAgentChat({ agent: chatAgent, message: text });
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', agent: res.agent, text: res.reply, mode: res.mode },
      ]);
    } finally {
      setSendingChat(false);
    }
  };

  const tabs = [
    { id: 'compliance', label: 'India Medicine Check (Yes/No)', icon: Pill },
    { id: 'ocr', label: 'Prescription to Hindi OCR', icon: ImagePlus },
    { id: 'triage', label: 'Disease & Doctor Suggestion', icon: Compass },
    { id: 'chat', label: 'Dual-Agent Chat', icon: Bot },
  ];

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="inline-flex flex-wrap bg-white border border-slate-200/80 rounded-lg p-1 shadow-sm gap-1">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors ${
                active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. India Medicine Compliance Check */}
      {tab === 'compliance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <Card className="lg:col-span-2">
            <CardHeader
              title="India Medicine Compliance Check"
              subtitle="Doctor AI Agent · Verifies approved, Schedule H restricted, and banned/FDC drugs in India"
            />
            <CardBody className="space-y-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  runMedCheck();
                }}
                className="flex gap-2"
              >
                <input
                  value={medQuery}
                  onChange={(e) => setMedQuery(e.target.value)}
                  placeholder="Enter brand name or generic salt (e.g. Dolo-650, Nimesulide + Paracetamol)..."
                  className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                />
                <Button type="submit" loading={checkingMed}>
                  Check Status
                </Button>
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-slate-400">Quick test:</span>
                {QUICK_MEDS.map((m) => (
                  <button
                    key={m}
                    onClick={() => runMedCheck(m)}
                    className="text-xs px-2.5 py-1 rounded-full border border-slate-200 bg-slate-50 text-slate-700 hover:border-brand-300 hover:bg-brand-50 transition-colors"
                  >
                    {m}
                  </button>
                ))}
              </div>

              {medResult && (
                <div
                  className={`rounded-xl border p-5 space-y-3 ${
                    medResult.approved_in_india === 'Yes'
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : medResult.approved_in_india === 'No'
                      ? 'bg-rose-50/70 border-rose-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {medResult.approved_in_india === 'Yes' ? (
                        <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0" />
                      ) : (
                        <ShieldAlert className="w-6 h-6 text-rose-700 shrink-0" />
                      )}
                      <div>
                        <div className="text-base font-bold text-slate-900">
                          Approved in India:{' '}
                          <span
                            className={
                              medResult.approved_in_india === 'Yes'
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }
                          >
                            {medResult.approved_in_india}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 mt-0.5">
                          {medResult.regulatory_status}
                        </div>
                      </div>
                    </div>
                    <Badge tone={medResult.mode === 'gemini_live' ? 'success' : 'neutral'}>
                      {medResult.mode === 'gemini_live' ? 'Gemini Live' : 'Verified Dataset'}
                    </Badge>
                  </div>

                  <p className="text-sm text-slate-800 leading-relaxed">{medResult.verdict_text}</p>

                  {medResult.primary_match && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      <div className="bg-white rounded-lg border border-slate-200/70 p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Dosage Parameters
                        </div>
                        <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                          {medResult.primary_match.dosage_params}
                        </p>
                      </div>
                      <div className="bg-white rounded-lg border border-slate-200/70 p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Safety & Warnings
                        </div>
                        <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                          {medResult.primary_match.warnings}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Reference Dataset Snapshot"
              subtitle="Sample CDSCO entries loaded in memory"
            />
            <div className="divide-y divide-slate-100 max-h-[440px] overflow-y-auto">
              {medCatalog.map((m) => (
                <button
                  key={m.id}
                  onClick={() => runMedCheck(m.brand_name)}
                  className="w-full text-left px-5 py-3 hover:bg-slate-50 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {m.brand_name}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">{m.generic_salt}</div>
                  </div>
                  <Badge tone={m.approved_in_india === 'Yes' ? 'success' : 'danger'}>
                    {m.approved_in_india}
                  </Badge>
                </button>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 2. Prescription Photo-to-Hindi OCR */}
      {tab === 'ocr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader
              title="Upload Prescription Photo"
              subtitle="Doctor AI Agent · Extracts medicines, dosage (1-0-1), and simple Hindi instructions via Gemini Vision"
            />
            <CardBody>
              <form onSubmit={handleExplainRx} className="space-y-4">
                <label className="block border-2 border-dashed border-slate-200 hover:border-brand-400 rounded-xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {rxPreview ? (
                    <img
                      src={rxPreview}
                      alt="Uploaded prescription"
                      className="max-h-52 mx-auto rounded-lg object-contain border border-slate-200"
                    />
                  ) : (
                    <div className="space-y-2">
                      <ImagePlus className="w-8 h-8 text-slate-400 mx-auto" />
                      <div className="text-sm font-medium text-slate-700">
                        Click to upload prescription photo
                      </div>
                      <div className="text-xs text-slate-400">
                        JPG, PNG, or WebP · or click Analyze below for demo sample
                      </div>
                    </div>
                  )}
                </label>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Optional: Paste prescription text manually
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Tab Pan-40 1-0-0 before breakfast x 5 days, Tab Dolo-650 1-0-1 after food"
                    value={rxManualText}
                    onChange={(e) => setRxManualText(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>

                <Button type="submit" loading={explainingRx} className="w-full">
                  Explain Prescription in Hindi
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Simple Hindi Explanation"
              subtitle="Patient-friendly dosage guide with Hindi audio readout"
              action={
                rxResult && (
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() => speakHindi(rxResult.hindi_summary)}
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Play Hindi Audio
                  </Button>
                )
              }
            />
            <CardBody className="space-y-4">
              {!rxResult ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Upload a prescription photo (or run demo extraction) to see medicines, dosage timings, and Hindi instructions.
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900">
                      {rxResult.diagnosis} · {rxResult.duration_days} day course
                    </div>
                    <Badge tone={rxResult.mode === 'gemini_live' ? 'success' : 'neutral'}>
                      {rxResult.mode === 'gemini_live' ? 'Gemini Vision' : 'Demo Extraction'}
                    </Badge>
                  </div>

                  <div className="rounded-xl bg-brand-50/80 border border-brand-200/70 p-4 space-y-2">
                    <p className="text-[14px] text-brand-900 hindi-text font-medium">
                      {rxResult.hindi_summary}
                    </p>
                    {rxResult.hinglish_summary && (
                      <p className="text-xs text-brand-800/80 leading-relaxed pt-1 border-t border-brand-200/60">
                        {rxResult.hinglish_summary}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2.5">
                    {rxResult.medicines.map((m, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-slate-200/80 bg-white space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900">{m.name}</span>
                          <Badge tone="brand" className="tabular-nums">
                            {m.dosage} · {m.timing}
                          </Badge>
                        </div>
                        <p className="text-xs text-slate-600 hindi-text">
                          {m.hindi_instruction}
                        </p>
                      </div>
                    ))}
                  </div>

                  {rxResult.precautions?.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Precautions
                      </div>
                      {rxResult.precautions.map((p, idx) => (
                        <div key={idx} className="text-xs text-slate-600 flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-brand-600 shrink-0 mt-0.5" />
                          <span className="hindi-text">{p}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* 3. Disease Category & Doctor Suggestion */}
      {tab === 'triage' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card>
            <CardHeader
              title="Disease Category & Doctor Suggestion"
              subtitle="Global AI Agent · Evaluates symptoms and matches the right clinic section and doctor"
            />
            <CardBody>
              <form onSubmit={handleDiseaseSuggest} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Describe patient symptoms
                  </label>
                  <textarea
                    required
                    rows={4}
                    placeholder="e.g. Right knee pain and stiffness in the morning while climbing stairs..."
                    value={symptomsInput}
                    onChange={(e) => setSymptomsInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    'High chest pain and dizziness with BP spike',
                    'Severe knee joint stiffness while walking',
                    'Skin rash and itching on both forearms',
                    'Child has fever and cough since yesterday',
                  ].map((sample) => (
                    <button
                      type="button"
                      key={sample}
                      onClick={() => setSymptomsInput(sample)}
                      className="text-xs px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200 text-slate-600 hover:border-brand-300"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
                <Button type="submit" loading={suggesting} className="w-full">
                  Recommend Department & Doctor
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader
              title="Recommended Clinical Match"
              subtitle="Matched directly from active clinic sections and doctors"
            />
            <CardBody>
              {!suggestion ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Enter symptoms to receive the probable condition category and recommended specialist.
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-base font-bold text-slate-900">
                      {suggestion.probable_category}
                    </div>
                    <Badge
                      tone={
                        suggestion.urgency === 'urgent'
                          ? 'danger'
                          : suggestion.urgency === 'priority'
                          ? 'warning'
                          : 'success'
                      }
                      dot
                    >
                      {suggestion.urgency}
                    </Badge>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">{suggestion.rationale}</p>

                  {suggestion.urgency === 'urgent' && (
                    <div className="flex items-start gap-2 rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      Elevated urgency detected. Recommend immediate in-clinic triage or emergency evaluation.
                    </div>
                  )}

                  <div className="space-y-2.5 pt-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Matched Specialist(s)
                    </div>
                    {suggestion.recommended_doctors.map((d) => (
                      <div
                        key={d.id}
                        className="p-3.5 rounded-xl border border-brand-200/70 bg-brand-50/40 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{d.name}</div>
                          <div className="text-xs text-slate-600 mt-0.5">
                            {d.section_name} · {d.clinic_name}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{d.availability}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-brand-800 tabular-nums">
                            ₹{d.consultation_fee}
                          </div>
                          <div className="text-[10.5px] text-slate-500">Consult fee</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* 4. Dual-Agent Chat */}
      {tab === 'chat' && (
        <Card className="overflow-hidden">
          <CardHeader
            title="Dual-Agent AI Chat Console"
            subtitle="Switch between the Doctor AI Agent and the Global AI Agent"
            action={
              <div className="inline-flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                <button
                  onClick={() => setChatAgent('doctor')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    chatAgent === 'doctor'
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Doctor Agent
                </button>
                <button
                  onClick={() => setChatAgent('global')}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    chatAgent === 'global'
                      ? 'bg-white text-brand-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Global Agent
                </button>
              </div>
            }
          />
          <div className="h-[380px] overflow-y-auto p-5 space-y-3.5 bg-slate-50/50">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[82%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-800 shadow-sm'
                  }`}
                >
                  {m.role === 'assistant' && (
                    <div className="text-[10.5px] font-semibold uppercase tracking-wider text-brand-700 mb-1">
                      {m.agent === 'doctor' ? 'Doctor AI Agent' : 'Global AI Agent'}
                    </div>
                  )}
                  <p className="whitespace-pre-wrap">{m.text}</p>
                </div>
              </div>
            ))}
          </div>
          <form
            onSubmit={handleSendChat}
            className="p-4 border-t border-slate-200 bg-white flex gap-2.5"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={
                chatAgent === 'doctor'
                  ? 'Ask Doctor Agent (e.g. "Is Dolo-650 approved in India?" or "Give morning summary")'
                  : 'Ask Global Agent (e.g. "Pending doctor payouts" or "Knee pain doctor suggestion")'
              }
              className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-600/20 focus:border-brand-600"
            />
            <Button type="submit" loading={sendingChat}>
              <Send className="w-4 h-4" />
              Send
            </Button>
          </form>
        </Card>
      )}
    </div>
  );
}
