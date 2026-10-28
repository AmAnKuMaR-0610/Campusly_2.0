export type EventCategory = 'technical' | 'cultural' | 'hardware' | 'sports';

export interface SquadPost {
  id: string;
  author: string;
  roleNeeded: string;
  contact: string;
}

export interface Coordinator {
  name: string;
  role: string;
  contact: string;
}

export interface CampusEvent {
  id: string;
  title: string;
  club: string;
  category: EventCategory;
  date: string;
  displayDate: { month: string; day: string };
  time: string;
  startTimeIso: string;
  endTimeIso: string;
  venue: string;
  points: number;
  seatsLeft: number;
  totalSeats: number;
  isRegistered: boolean;
  registrationStatus: 'open' | 'closing_soon' | 'sold_out';
  shortDesc: string;
  fullDesc: string;
  eligibility: string;
  entryFee: string;
  posterBg: string; // Tailwind gradient / brutalist color accent
  coordinators: Coordinator[];
  prerequisites?: string[];
  squadPosts?: SquadPost[];
}

export interface Club {
  id: string;
  name: string;
  code: string;
  category: string;
  summary: string;
  department: string;
  recruitmentStatus: string;
  slotsAvailable?: number;
}

export interface ActivityItem {
  id: string;
  title: string;
  category: string;
  date: string;
  points: number;
  status: 'verified' | 'pending' | 'rejected';
  certificateUrl?: string;
}