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
  clubId?: string;
  organizerId?: string;
  category: EventCategory;
  status: EventStatus;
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
  recruitmentStatus: string;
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
  proofMime?: string | null;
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
  pendingPoints: number;
  requiredPoints: number;
  pointsToGo: number;
  byCategory: Record<string, number>;
}

export interface CalendarConflict {
  a: string;
  b: string;
  overlapMinutes: number;
}

export interface CalendarData {
  events: CampusEvent[];
  conflicts: CalendarConflict[];
  count: number;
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
  name: string;
  description: string;
  category: StallCategory;
  zone: string;
  exactSpot: string;
  priceRange: string;
  highlights: string[];
  timings: string;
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
  email: string;
  usn: string | null;
  branch: string | null;
  semester: number | null;
  gradYear: number | null;
  role: UserRole;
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
  requiredPoints: number;
}
