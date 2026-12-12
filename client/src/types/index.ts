export type EventCategory =
  | 'technical'
  | 'cultural'
  | 'hardware'
  | 'sports'
  | 'volunteering'
  | 'recruitment';

export type EventStatus = 'DRAFT' | 'PENDING' | 'APPROVED' | 'REJECTED';

export interface Coordinator {
  name: string;
  role: string;
  contact: string;
}

export interface ClubTheme {
  themeKey: string;
  accentColor: string;
  bgStyle: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  club: string;
  clubCode?: string;
  department?: string;
  clubId?: string;
  organizerId?: string;
  category: EventCategory;
  status: EventStatus;
  isLiveNow?: boolean;
  proposedPoints?: number;
  approvedPoints?: number | null;
  rejectionReason?: string | null;
  date: string;
  displayDate: { month: string; day: string };
  time: string;
  startTimeIso: string;
  endTimeIso: string;
  venue: string;
  points: number;
  projectedPoints?: number;
  clashWith?: { id: string; title: string; overlapMinutes: number } | null;
  seatsLeft: number;
  totalSeats: number;
  registeredCount?: number;
  isRegistered: boolean;
  isBookmarked?: boolean;
  completed?: boolean;
  registrationStatus: 'open' | 'closing_soon' | 'sold_out';
  shortDesc: string;
  fullDesc: string;
  eligibility: string;
  entryFee: string;
  posterBg: string;
  posterUrl?: string | null;
  coordinators: Coordinator[];
  prerequisites?: string[];
  clubTheme?: ClubTheme;
  organizer?: { id: string; name: string; email: string };
}

export interface Club {
  id: string;
  name: string;
  code: string;
  category: string;
  summary: string;
  about?: string;
  department: string;
  isRecruiting: boolean;
  slotsAvailable?: number | null;
  established?: number | null;
  memberCount?: number;
  themeKey: string;
  accentColor: string;
  bgStyle: string;
  leadCoordinator?: { name?: string; role?: string; contact?: string };
  facultyAdvisor?: { name?: string; designation?: string; email?: string };
  openRoles?: string[];
  flagshipFests?: string[];
  socialLinks?: Record<string, string>;
  _count?: { events: number };
}

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  date: string;
  points: number;
  status: 'verified' | 'pending' | 'rejected';
  role?: string;
  hasProof?: boolean;
  submittedAt?: string | null;
  certificateId?: string | null;
  proofMime?: string | null;
  fileUrl?: string | null;
  rejectionReason?: string | null;
}

export interface PendingActivityItem extends ActivityItem {
  student: {
    id: string;
    name: string;
    usn: string | null;
    email: string;
    branch?: string | null;
    semester?: number | null;
  };
}

export interface PortfolioData {
  activities: ActivityItem[];
  totalPoints: number;
  verifiedPoints: number;
  pendingPoints: number;
  requiredPoints: number;
  pointsToGo: number;
  byCategory: Record<string, number>;
  verifiedCount: number;
  pendingCount: number;
  certificatesCount: number;
  certificates: ActivityItem[];
  domainHealth: 'healthy' | 'needs_balance';
  semesterPace: string;
}

export interface CalendarConflict {
  a: string;
  b: string;
  aTitle?: string;
  bTitle?: string;
  overlapMinutes: number;
  overlapLabel?: string;
}

export interface CalendarTimelineItem {
  id: string;
  eventId?: string | null;
  title: string;
  club: string;
  department: string;
  category: string;
  displayDate: { month: string; day: string };
  dayName: string;
  date: string;
  time: string;
  startTimeIso: string;
  endTimeIso: string;
  venue: string;
  points: number;
  slotStatus: 'confirmed' | 'overlap' | 'saved' | 'attended';
  overlapWith?: { eventId: string; title: string; overlapMinutes: number; overlapLabel: string } | null;
  reminderEnabled: boolean;
  activityStatus?: string;
}

export interface CalendarKpi {
  nextEvent: {
    id: string;
    title: string;
    dayName: string;
    displayDate: { month: string; day: string };
    startTime: string;
    venue: string;
    seatLabel: string;
  } | null;
  conflictCount: number;
  firstConflict: CalendarConflict | null;
  completedCount: number;
  loggedPoints: number;
  verifiedCertificatesCount: number;
  allVerified: boolean;
}

export interface CalendarData {
  events: CampusEvent[];
  conflicts: CalendarConflict[];
  count: number;
  kpi: CalendarKpi;
  timeline: CalendarTimelineItem[];
  pastAttended: CalendarTimelineItem[];
}

export interface UnifiedSearchResult {
  events: Array<{ id: string; title: string; venue: string; category: string; club: string; points: number }>;
  clubs: Array<{ id: string; name: string; code: string; department: string; category: string; isRecruiting: boolean }>;
  stalls: Array<{ id: string; stallNumber: string; name: string; category: string; zone: string; priceRange: string }>;
}

export interface ReminderItem {
  id: string;
  title: string;
  category: 'urgent' | 'event' | 'portfolio';
  timeNotice: string;
  eventDate: string;
  venue: string;
  isRead: boolean;
  createdAt?: string;
}

export type SquadCategory = 'hackathon' | 'design' | 'robotics' | 'paper';

export interface SquadListing {
  id: string;
  eventName: string;
  category: SquadCategory;
  title: string;
  author: string;
  authorId: string;
  branch: string;
  skillsNeeded: string[];
  slotsOpen: number;
  contact: string;
}

export type StallCategory = 'food' | 'posters' | 'accessories' | 'fragrance' | 'other';
export type StallStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface CampusStall {
  id: string;
  stallNumber: string;
  festTitle?: string;
  festDateRange?: string;
  name: string;
  description: string;
  category: StallCategory;
  zone: string;
  exactSpot: string;
  priceRange: string;
  highlights: string[];
  timings: string;
  queueStatus: 'open' | 'popular' | 'busy' | string;
  waitTimeMinutes: number;
  status: StallStatus;
  rejectionReason?: string | null;
  imageUrl?: string | null;
  clubId?: string | null;
  clubName?: string | null;
  ownerId: string;
  ownerName?: string | null;
  ownerEmail?: string | null;
  eventId?: string | null;
  eventTitle?: string | null;
  createdAt?: string;
}

export interface EventRegistrationRecord {
  id: string;
  registeredAt: string;
  teamName: string | null;
  usn: string | null;
  name: string;
  email: string;
  branch: string | null;
  semester: number | null;
}

export interface ProctorStudent {
  id: string;
  name: string;
  email: string;
  usn: string | null;
  branch: string | null;
  semester: number | null;
  gradYear: number | null;
  role: UserRole;
  coordinatorClubId: string | null;
  coordinatorClub: { id: string; name: string; code: string } | null;
  activityPoints: number;
  targetPoints: number;
}

export interface ProctorCandidate {
  id: string;
  name: string;
  email: string;
  usn: string | null;
  branch: string | null;
  semester: number | null;
  gradYear: number | null;
  role: 'STUDENT' | 'COORDINATOR';
  coordinatorClubId: string | null;
  coordinatorOf: { id: string; name: string; code: string } | null;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  targetType: string;
  targetId: string;
  oldPoints: number | null;
  newPoints: number | null;
  reason: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  actor: { id: string; name: string; email: string };
}

export type UserRole = 'STUDENT' | 'COORDINATOR' | 'PROCTOR';

export interface AuthUser {
  id: string;
  name: string;
  initials?: string;
  email: string;
  usn: string | null;
  branch: string | null;
  semester: number | null;
  gradYear: number | null;
  role: UserRole;
  campus?: string;
  targetPoints?: number;
  themePreference?: 'light' | 'dark';
  coordinatorClubId: string | null;
  coordinatorClub: {
    id: string;
    name: string;
    code: string;
    themeKey: string;
    accentColor: string;
    bgStyle: string;
  } | null;
  emailReminders: boolean;
  clashWarnings: boolean;
  points: number;
  verifiedPoints: number;
  pendingPoints: number;
  requiredPoints: number;
}
