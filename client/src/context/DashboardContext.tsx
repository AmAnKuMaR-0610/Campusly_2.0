import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { fetchMyCalendar, fetchProctorPendingEvents, fetchProctorPendingStalls, fetchReminders } from '../services/api';

async function approvalCount() {
  const [events, stalls] = await Promise.all([fetchProctorPendingEvents(1, 1), fetchProctorPendingStalls(1, 1)]);
  return events.total + stalls.total;
}

interface DashboardContextValue {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  calendarCount: number;
  unreadReminders: number;
  pendingApprovalsCount: number;
  refreshCounts: () => Promise<void>;
}

const DashboardContext = createContext<DashboardContextValue | null>(null);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  return <DashboardSession key={user?.id ?? 'guest'}>{children}</DashboardSession>;
}

function DashboardSession({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [calendarCount, setCalendarCount] = useState(0);
  const [unreadReminders, setUnreadReminders] = useState(0);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);

  const refreshCounts = useCallback(async () => {
    if (!user) return;
    try {
      if (user.role === 'PROCTOR') {
        setPendingApprovalsCount(await approvalCount());
      } else {
        const [cal, rem] = await Promise.all([fetchMyCalendar(), fetchReminders()]);
        setCalendarCount(cal.count);
        setUnreadReminders(rem.unread);
      }
    } catch {
      // Non-critical sidebar badge sync
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    if (user.role === 'PROCTOR') {
      approvalCount()
        .then((total) => {
          if (active) setPendingApprovalsCount(total);
        })
        .catch(() => {});
    } else {
      Promise.all([fetchMyCalendar(), fetchReminders()])
        .then(([cal, rem]) => {
          if (!active) return;
          setCalendarCount(cal.count);
          setUnreadReminders(rem.unread);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [user]);

  const value = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      calendarCount,
      unreadReminders,
      pendingApprovalsCount,
      refreshCounts,
    }),
    [searchQuery, calendarCount, unreadReminders, pendingApprovalsCount, refreshCounts]
  );

  return <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used inside <DashboardProvider>');
  return ctx;
}
