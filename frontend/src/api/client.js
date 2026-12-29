const API_BASE = '/api';
const TOKEN_KEY = 'arogya_ai_token';
const USER_KEY = 'arogya_ai_user';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      // ignore non-JSON errors
    }
    throw new Error(detail);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return res.json();
  }
  return res;
}

export const api = {
  // Auth
  login: (payload) =>
    request('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) =>
    request('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => request('/auth/me'),

  // System & Overview
  getHealth: () => request('/health'),
  getOverview: () => request('/overview'),

  // Clinics & Sections
  getClinics: () => request('/clinics'),
  createClinic: (payload) =>
    request('/clinics', { method: 'POST', body: JSON.stringify(payload) }),
  getSections: (clinicId) =>
    request(`/clinics/sections${clinicId ? `?clinic_id=${encodeURIComponent(clinicId)}` : ''}`),
  createSection: (payload) =>
    request('/clinics/sections', { method: 'POST', body: JSON.stringify(payload) }),

  // Doctors
  getDoctors: (clinicId) =>
    request(`/doctors${clinicId ? `?clinic_id=${encodeURIComponent(clinicId)}` : ''}`),
  createDoctor: (payload) =>
    request('/doctors', { method: 'POST', body: JSON.stringify(payload) }),
  getDoctorPatients: (doctorId) => request(`/doctors/${doctorId}/patients`),
  getDoctorDailySummary: (doctorId) => request(`/doctors/${doctorId}/daily-summary`),

  // Patients, Reports & Prescriptions
  getPatients: (clinicId) =>
    request(`/patients${clinicId ? `?clinic_id=${encodeURIComponent(clinicId)}` : ''}`),
  createPatient: (payload) =>
    request('/patients', { method: 'POST', body: JSON.stringify(payload) }),
  getDailyReports: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => Boolean(v))
    ).toString();
    return request(`/patients/reports${qs ? `?${qs}` : ''}`);
  },
  createDailyReport: (payload) =>
    request('/patients/reports', { method: 'POST', body: JSON.stringify(payload) }),
  getPrescriptions: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => Boolean(v))
    ).toString();
    return request(`/patients/prescriptions${qs ? `?${qs}` : ''}`);
  },
  createPrescription: (payload) =>
    request('/patients/prescriptions', { method: 'POST', body: JSON.stringify(payload) }),

  // Payments & Settlements
  getPayments: () => request('/payments'),
  settleDoctorPayment: (doctorId, payload) =>
    request(`/payments/${doctorId}/settle`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Dual-Agent AI (Gemini) + Server gTTS Hindi Audio
  getIndianMedicines: () => request('/ai/medicines'),
  checkMedicineCompliance: (query) =>
    request('/ai/doctor/medicine-check', {
      method: 'POST',
      body: JSON.stringify({ query }),
    }),
  getDoctorSummaryAI: (doctorId) =>
    request('/ai/doctor/summary', {
      method: 'POST',
      body: JSON.stringify({ doctor_id: doctorId }),
    }),
  explainPrescription: (formData) =>
    request('/ai/doctor/prescription-explain', {
      method: 'POST',
      body: formData,
    }),
  suggestDiseaseAndDoctor: (symptomsText, clinicId) =>
    request('/ai/global/disease-suggestion', {
      method: 'POST',
      body: JSON.stringify({ symptoms_text: symptomsText, clinic_id: clinicId || null }),
    }),
  getGlobalFinanceOverview: () => request('/ai/global/finance-overview'),
  sendAgentChat: (payload) =>
    request('/ai/chat', { method: 'POST', body: JSON.stringify(payload) }),
  playHindiAudio: async (text) => {
    try {
      const res = await fetch(`${API_BASE}/ai/tts-hindi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      if (!res.ok) throw new Error('TTS fallback');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play();
      return 'server_gtts';
    } catch {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'hi-IN';
        utter.rate = 0.92;
        window.speechSynthesis.speak(utter);
        return 'browser_speech';
      }
      return 'unavailable';
    }
  },

  // Day-4 WhatsApp Reminders & APScheduler
  scanReminders: () => request('/reminders/scan'),
  getSchedulerStatus: () => request('/reminders/scheduler-status'),
  runSchedulerNow: () => request('/reminders/run-now', { method: 'POST' }),
  triggerReminder: (rxId) =>
    request(`/reminders/${rxId}/trigger`, { method: 'POST' }),
  logReminderReply: (rxId, payload) =>
    request(`/reminders/${rxId}/reply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Separate PDF & CSV Exports
  getPatientPdfUrl: (patientId) => `${API_BASE}/exports/patients/${patientId}/pdf`,
  getPatientCsvUrl: (patientId) => `${API_BASE}/exports/patients/${patientId}/csv`,
  getPatientsPdfUrl: () => `${API_BASE}/exports/patients/pdf`,
  getPatientsCsvUrl: () => `${API_BASE}/exports/patients/csv`,
  getPaymentsPdfUrl: () => `${API_BASE}/exports/payments/pdf`,
  getPaymentsCsvUrl: () => `${API_BASE}/exports/payments/csv`,
  getReportsPdfUrl: (doctorId) =>
    `${API_BASE}/exports/reports/pdf${doctorId ? `?doctor_id=${encodeURIComponent(doctorId)}` : ''}`,
  getReportsCsvUrl: (doctorId) =>
    `${API_BASE}/exports/reports/csv${doctorId ? `?doctor_id=${encodeURIComponent(doctorId)}` : ''}`,
  getRemindersPdfUrl: () => `${API_BASE}/exports/reminders/pdf`,
  getRemindersCsvUrl: () => `${API_BASE}/exports/reminders/csv`,
};
