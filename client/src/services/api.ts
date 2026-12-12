import axios, { AxiosError } from 'axios';
import type {
  ActivityItem,
  AuditLogEntry,
  AuthUser,
  CalendarData,
  CampusEvent,
  CampusStall,
  Club,
  Coordinator,
  EventCategory,
  EventRegistrationRecord,
  PendingActivityItem,
  PortfolioData,
  ProctorCandidate,
  ProctorStudent,
  ReminderItem,
  SquadCategory,
  SquadListing,
  UnifiedSearchResult,
} from '../types';

export const TOKEN_KEY = 'campusly_token';
export const UNAUTHORIZED_EVENT = 'campusly:unauthorized';

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api';
const API_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

export const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
});

export function resolveAssetUrl(url?: string | null): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

// Attach the login token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// If the server says our token is invalid/expired, log the user out everywhere
api.interceptors.response.use(
  (res) => res,
  (err: AxiosError) => {
    const hadToken = !!localStorage.getItem(TOKEN_KEY);
    const isAuthAttempt =
      err.config?.url?.startsWith('/auth/login') || err.config?.url?.startsWith('/auth/register');
    if (err.response?.status === 401 && hadToken && !isAuthAttempt) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(err);
  }
);

export function getErrorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Connection interrupted. Check your network and try again.';
    const data = err.response.data as {
      message?: string;
      errors?: { field: string; message: string }[];
    };
    if (data?.errors?.length) return data.errors.map((e) => e.message).join(', ');
    if (data?.message) return data.message;
  }
  return 'Something went wrong. Please try again.';
}

export interface ClashInfo {
  id: string;
  title: string;
  venue: string;
  startTimeIso: string;
  endTimeIso: string;
  overlapMinutes: number;
}

export function getClashes(err: unknown): ClashInfo[] | null {
  if (axios.isAxiosError(err) && err.response?.status === 409) {
    const d = (err.response.data as { details?: { code?: string; clashes?: ClashInfo[] } })?.details;
    if (d?.code === 'CLASH') return d.clashes ?? [];
  }
  return null;
}

/* ---- Auth ---- */
export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  usn?: string;
  branch?: string;
  semester?: number;
  gradYear?: number;
}

export interface UpdateProfileInput {
  name?: string;
  usn?: string | null;
  branch?: string | null;
  semester?: number | null;
  gradYear?: number | null;
  themePreference?: 'light' | 'dark';
  emailReminders?: boolean;
  clashWarnings?: boolean;
}

export const registerUserApi = async (
  body: RegisterInput
): Promise<{ token: string; user: AuthUser }> => (await api.post('/auth/register', body)).data;

export const updateProfileApi = async (body: UpdateProfileInput): Promise<AuthUser> =>
  (await api.patch('/auth/me', body)).data.user;

export const changePasswordApi = async (body: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> => (await api.post('/auth/change-password', body)).data;

/* ---- Events ---- */
export interface EventFilters {
  category?: string;
  q?: string;
  clubId?: string;
  hasSeats?: boolean;
  highPoints?: boolean;
  saved?: boolean;
  page?: number;
  limit?: number;
}

export interface EventWriteInput {
  title: string;
  clubId?: string;
  category: EventCategory;
  shortDesc: string;
  fullDesc: string;
  venue: string;
  startTime: string;
  endTime: string;
  points: number;
  totalSeats: number;
  eligibility: string;
  entryFee: string;
  posterBg?: string;
  coordinators: Coordinator[];
  prerequisites: string[];
  submit?: boolean;
}

export const fetchEventsPaginated = async (
  filters?: EventFilters
): Promise<{ events: CampusEvent[]; total: number; savedCount: number; page: number; totalPages: number }> => {
  const params: Record<string, string> = {};
  if (filters?.category && filters.category !== 'all') params.category = filters.category;
  if (filters?.q?.trim()) params.q = filters.q.trim();
  if (filters?.clubId) params.clubId = filters.clubId;
  if (filters?.hasSeats) params.hasSeats = 'true';
  if (filters?.highPoints) params.highPoints = 'true';
  if (filters?.saved) params.saved = 'true';
  if (filters?.page) params.page = String(filters.page);
  if (filters?.limit) params.limit = String(filters.limit);
  return (await api.get('/events', { params })).data;
};

export const fetchEvents = async (filters?: EventFilters): Promise<CampusEvent[]> =>
  (await fetchEventsPaginated(filters)).events;

export const fetchMyClubEvents = async (): Promise<CampusEvent[]> =>
  (await api.get('/events/mine')).data.events;

export const createEventApi = async (body: EventWriteInput): Promise<CampusEvent> =>
  (await api.post('/events', body)).data.event;

export const updateEventApi = async (
  id: string,
  body: Partial<EventWriteInput>
): Promise<CampusEvent> => (await api.put(`/events/${id}`, body)).data.event;

export const submitEventForApprovalApi = async (id: string): Promise<CampusEvent> =>
  (await api.post(`/events/${id}/submit`)).data.event;

export const uploadEventPosterApi = async (id: string, file: File): Promise<CampusEvent> => {
  const form = new FormData();
  form.append('file', file);
  return (await api.post(`/events/${id}/poster`, form)).data.event;
};

export const deleteEventApi = async (id: string): Promise<void> => {
  await api.delete(`/events/${id}`);
};

export const fetchEventRegistrationsApi = async (
  id: string
): Promise<EventRegistrationRecord[]> =>
  (await api.get(`/events/${id}/registrations`)).data.registrations;

export const completeEventApi = async (
  id: string, attendeeIds: string[]
): Promise<{ awarded: number; points: number }> => (await api.post(`/events/${id}/complete`, { attendeeIds }, { timeout: 120000 })).data;

export const registerForEvent = (
  id: string,
  body: { usn?: string; name?: string; teamName?: string; force?: boolean }
) => api.post(`/events/${id}/register`, body);

export const unregisterFromEvent = (id: string) => api.delete(`/events/${id}/register`);

export const setBookmark = (id: string, on: boolean) =>
  on ? api.put(`/events/${id}/bookmark`) : api.delete(`/events/${id}/bookmark`);

export const toggleBookmarkApi = (id: string) => api.post(`/events/${id}/bookmark`);

/* ---- Clubs ---- */
export const fetchClubsFiltered = async (filters?: {
  category?: string;
  auditionsOpen?: boolean;
  search?: string;
}): Promise<{ clubs: Club[]; total?: number }> => {
  const params: Record<string, string> = {};
  if (filters?.category && filters.category !== 'all') params.category = filters.category;
  if (filters?.auditionsOpen) params.auditionsOpen = 'true';
  if (filters?.search?.trim()) params.search = filters.search.trim();
  const data = (await api.get('/clubs', { params })).data;
  return Array.isArray(data) ? { clubs: data } : data;
};

export const fetchClubs = async (): Promise<Club[]> => (await fetchClubsFiltered()).clubs;

export const fetchClubDetail = async (
  id: string, signal?: AbortSignal
): Promise<{ club: Club; events: CampusEvent[] }> => (await api.get(`/clubs/${id}`, { signal })).data;

export const toggleClubRecruitmentApi = async (
  id: string,
  isRecruiting: boolean
): Promise<Club> => (await api.patch(`/clubs/${id}/recruitment`, { isRecruiting })).data.club;

export interface ClubWriteInput {
  name: string;
  code: string;
  category: string;
  department: string;
  summary: string;
  about?: string;
  isRecruiting?: boolean;
  established?: number | null;
  memberCount?: number;
  themeKey?: string;
  accentColor?: string;
  bgStyle?: string;
  flagshipFests?: string[];
  coordinatorUserId?: string | null;
}

export const createClubApi = async (body: ClubWriteInput): Promise<Club> =>
  (await api.post('/clubs', body)).data.club;

export const updateClubApi = async (id: string, body: Partial<ClubWriteInput>): Promise<Club> =>
  (await api.put(`/clubs/${id}`, body)).data.club;

/* ---- Calendar ---- */
export const fetchMyCalendar = async (): Promise<CalendarData> =>
  (await api.get('/calendar')).data;

export const resolveCalendarClashApi = async (keepEventId: string, dropEventId: string) =>
  (await api.post('/calendar/resolve-clash', { keepEventId, dropEventId })).data;

export const toggleCalendarReminderApi = async (
  eventId: string
): Promise<{ eventId: string; reminderEnabled: boolean }> =>
  (await api.post(`/calendar/${eventId}/reminder`)).data;

/* ---- Portfolio & Activities ---- */
export const fetchPortfolio = async (): Promise<PortfolioData> =>
  (await api.get('/portfolio')).data;

export const submitActivityApi = async (body: {
  title: string;
  category: string;
  role: string;
  date: string;
  points: number;
  proofFile?: File | null;
}) => {
  const form = new FormData();
  form.append('title', body.title);
  form.append('category', body.category);
  form.append('role', body.role);
  form.append('date', body.date);
  form.append('points', String(body.points));
  if (body.proofFile) form.append('proof', body.proofFile);
  return (await api.post('/activities', form)).data.activity;
};

export const fetchActivityProofPreview = async (
  id: string, asBlob = false
): Promise<{ url: string; mime: string | null; revoke?: () => void }> => {
  const res = await api.get<{ url: string; mime: string | null; isApiStream?: boolean }>(
    `/activities/${id}/proof`
  );
  if (res.data.isApiStream || asBlob) {
    let blob: Blob;
    if (res.data.isApiStream) {
      blob = (await api.get<Blob>(`/activities/${id}/proof?raw=1`, { responseType: 'blob' })).data;
    } else {
      // Signed storage links must never receive the Campusly bearer token.
      const response = await fetch(res.data.url, { credentials: 'omit' });
      if (!response.ok) throw new Error('Document unavailable');
      blob = await response.blob();
    }
    const blobUrl = URL.createObjectURL(blob);
    return {
      url: blobUrl,
      mime: res.data.mime ?? blob.type ?? null,
      revoke: () => URL.revokeObjectURL(blobUrl),
    };
  }
  return { url: res.data.url, mime: res.data.mime };
};

export const deleteActivityApi = async (id: string): Promise<void> => {
  await api.delete(`/activities/${id}`);
};

export const uploadCertificateApi = async (body: {
  title: string;
  category: string;
  role: string;
  date: string;
  points: number;
  proofFile?: File | null;
}) => {
  const form = new FormData();
  form.append('title', body.title);
  form.append('category', body.category);
  form.append('role', body.role);
  form.append('date', body.date);
  form.append('points', String(body.points));
  if (body.proofFile) form.append('proof', body.proofFile);
  return (await api.post('/portfolio/certificates', form)).data.activity;
};

export const unifiedSearchApi = async (q: string): Promise<UnifiedSearchResult> =>
  (await api.get('/search', { params: { q } })).data;

/* ---- Stalls ---- */
export const fetchStallsPaginated = async (filters?: {
  q?: string;
  category?: string;
  zone?: string;
  eventId?: string;
  page?: number;
  limit?: number;
}): Promise<{
  fest?: { title: string; dateRange: string };
  stalls: CampusStall[];
  total: number;
  allTotal?: number;
  zoneCounts?: Record<string, number>;
  page: number;
  totalPages: number;
}> => {
  const params: Record<string, string> = {};
  if (filters?.q?.trim()) params.q = filters.q.trim();
  if (filters?.category && filters.category !== 'all') params.category = filters.category;
  if (filters?.zone && filters.zone !== 'all') params.zone = filters.zone;
  if (filters?.eventId && filters.eventId !== 'all') params.eventId = filters.eventId;
  if (filters?.page) params.page = String(filters.page);
  if (filters?.limit) params.limit = String(filters.limit);
  return (await api.get('/stalls', { params })).data;
};

export const fetchMyStalls = async (): Promise<CampusStall[]> =>
  (await api.get('/stalls/mine')).data.stalls;

export const applyStallApi = async (body: {
  name: string;
  description: string;
  category: string;
  zone: string;
  exactSpot: string;
  priceRange: string;
  highlights: string;
  timings: string;
  eventId?: string;
  imageFile?: File | null;
}): Promise<CampusStall> => {
  const form = new FormData();
  form.append('name', body.name);
  form.append('description', body.description);
  form.append('category', body.category);
  form.append('zone', body.zone);
  form.append('exactSpot', body.exactSpot);
  form.append('priceRange', body.priceRange);
  form.append('highlights', body.highlights);
  form.append('timings', body.timings);
  if (body.eventId) form.append('eventId', body.eventId);
  if (body.imageFile) form.append('file', body.imageFile);
  return (await api.post('/stalls', form)).data.stall;
};

export const deleteStallApi = async (id: string): Promise<void> => {
  await api.delete(`/stalls/${id}`);
};

/* ---- Proctor Administration ---- */
export const fetchProctorPendingEvents = async (
  page = 1,
  limit = 20
): Promise<{ events: CampusEvent[]; total: number; page: number; totalPages: number }> =>
  (await api.get('/proctor/events/pending', { params: { page, limit } })).data;

export const decideProctorEventApi = async (
  id: string,
  body: { decision: 'APPROVED' | 'REJECTED'; approvedPoints?: number; reason?: string }
): Promise<CampusEvent> => (await api.patch(`/proctor/events/${id}/decision`, body)).data.event;

export const fetchProctorPendingActivities = async (
  page = 1,
  limit = 20
): Promise<{ activities: PendingActivityItem[]; total: number; page: number; totalPages: number }> =>
  (await api.get('/proctor/activities/pending', { params: { page, limit } })).data;

export const decideProctorActivityApi = async (
  id: string,
  body: { status: 'verified' | 'rejected'; points?: number; reason?: string }
) => (await api.patch(`/proctor/activities/${id}/status`, body)).data.activity;

export const fetchProctorPendingStalls = async (
  page = 1,
  limit = 20
): Promise<{ stalls: CampusStall[]; total: number; page: number; totalPages: number }> =>
  (await api.get('/proctor/stalls/pending', { params: { page, limit } })).data;

export const decideProctorStallApi = async (
  id: string,
  body: { decision: 'APPROVED' | 'REJECTED'; reason?: string }
) => (await api.patch(`/proctor/stalls/${id}/decision`, body)).data.stall;

export const fetchStudentDocuments = async (id: string, signal: AbortSignal): Promise<ActivityItem[]> =>
  (await api.get(`/proctor/students/${id}/documents`, { signal })).data.documents;

export const fetchProctorStudents = async (
  q?: string,
  branch?: string
): Promise<ProctorStudent[]> =>
  (
    await api.get('/proctor/students', {
      params: {
        ...(q?.trim() ? { q: q.trim() } : {}),
        ...(branch && branch !== 'ALL' ? { branch } : {}),
      },
    })
  ).data.students;

export const updateProctorStudentApi = async (
  userId: string,
  body: {
    name?: string;
    usn?: string | null;
    branch?: string | null;
    semester?: number | null;
    gradYear?: number | null;
  }
): Promise<ProctorStudent> =>
  (await api.patch(`/proctor/students/${userId}`, body)).data.student;

export const fetchProctorCoordinators = async (
  q?: string
): Promise<{
  candidates: ProctorCandidate[];
  clubs: Array<{ id: string; name: string; code: string; category: string }>;
}> =>
  (await api.get('/proctor/coordinators', { params: q?.trim() ? { q: q.trim() } : {} })).data;

export const assignCoordinatorApi = async (
  userId: string,
  body: { role: 'STUDENT' | 'COORDINATOR'; clubId?: string | null }
): Promise<ProctorCandidate> =>
  (await api.patch(`/proctor/coordinators/${userId}`, body)).data.user;

export const fetchProctorAuditLogs = async (
  page = 1,
  limit = 25
): Promise<{ logs: AuditLogEntry[]; total: number; page: number; totalPages: number }> =>
  (await api.get('/proctor/audit-logs', { params: { page, limit } })).data;

/* ---- Reminders ---- */
export const fetchReminders = async (): Promise<{ reminders: ReminderItem[]; unread: number }> =>
  (await api.get('/reminders')).data;

export const markAllRemindersReadApi = async (): Promise<void> => {
  await api.post('/reminders/read-all');
};

export const toggleReminderReadApi = async (id: string): Promise<ReminderItem> =>
  (await api.patch(`/reminders/${id}/toggle-read`)).data.reminder;

export const deleteReminderApi = async (id: string): Promise<void> => {
  await api.delete(`/reminders/${id}`);
};

/* ---- Squads ---- */
export const fetchSquads = async (category: string, page: number): Promise<{
  squads: SquadListing[]; totalPages: number;
}> => (await api.get('/squads', { params: { category, page } })).data;

export const closeSquadApi = (id: string) => api.patch(`/squads/${id}/close`);

export const createSquadApi = async (body: {
  eventName: string;
  category: SquadCategory;
  title: string;
  skillsNeeded: string[];
  slotsOpen: number;
  contact: string;
}): Promise<SquadListing> => (await api.post('/squads', body)).data.squad;

export const deleteSquadApi = async (id: string): Promise<void> => {
  await api.delete(`/squads/${id}`);
};
