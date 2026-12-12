import { useEffect, useState } from 'react';
import { GraduationCap, Search } from 'lucide-react';
import { fetchProctorStudents, getErrorMessage } from '../services/api';
import type { ProctorStudent } from '../types';

export default function ProctorStudentsPage() {
  const [students, setStudents] = useState<ProctorStudent[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchProctorStudents(searchQuery, branchFilter)
      .then((rows) => {
        if (!active) return;
        setStudents(rows);
        setError('');
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchQuery, branchFilter]);

  const branches = ['ALL', 'CSE', 'ISE', 'ECE', 'AIML', 'MECH', 'EEE', 'CIVIL'];

  return (
    <div className="space-y-6">
      <div className="campus-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-indigo-600 text-white">
              <GraduationCap size={16} />
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
              Student Directory &amp; Activity Ledger
            </h1>
          </div>
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            Track 100 AICTE activity point progress across batches and departments.
          </p>
        </div>

        <div className="text-xs font-mono bg-[var(--surface-secondary)] text-[var(--text-primary)] px-3.5 py-2 border border-[var(--border)] rounded-full shrink-0">
          Showing: <strong className="text-indigo-600 dark:text-indigo-400">{students.length} Students</strong>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {branches.map((br) => (
            <button
              key={br}
              type="button"
              onClick={() => setBranchFilter(br)}
              className={`text-xs font-mono font-bold px-3.5 py-1.5 rounded-full shrink-0 ${
                branchFilter === br ? 'campus-chip-active shadow-sm' : 'campus-chip'
              }`}
            >
              {br}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={13} className="absolute left-3.5 top-2.5 text-[var(--text-secondary)]" />
          <input
            type="text"
            placeholder="Search name, USN, email…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-mono campus-input rounded-full pl-9 pr-3 py-2"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs font-mono text-rose-600 dark:text-rose-300">
          {error}
        </div>
      )}

      <div className="campus-card overflow-hidden">
        <div className="grid grid-cols-12 px-5 py-3 text-[11px] font-mono font-bold text-[var(--text-secondary)] uppercase tracking-wider bg-[var(--surface-secondary)] border-b border-[var(--border)]">
          <div className="col-span-5 sm:col-span-5">Student</div>
          <div className="col-span-3 sm:col-span-3">Department</div>
          <div className="col-span-4 sm:col-span-4 text-right">Activity Points / 100</div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-[var(--text-secondary)]">Loading students…</div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-[var(--text-secondary)]">
            No students match this filter.
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {students.map((st) => {
              const pct = Math.min(100, st.activityPoints);
              const cleared = st.activityPoints >= 100;
              return (
                <div
                  key={st.id}
                  className="grid grid-cols-12 px-5 py-3.5 items-center hover:bg-[var(--surface-secondary)]/50 transition-colors"
                >
                  <div className="col-span-5 sm:col-span-5 min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <strong className="text-xs font-bold text-[var(--text-primary)] truncate">
                        {st.name}
                      </strong>
                      {st.role === 'COORDINATOR' && st.coordinatorClub && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 shrink-0">
                          {st.coordinatorClub.code} Coord
                        </span>
                      )}
                    </div>
                    <span className="block text-[11px] font-mono text-[var(--text-secondary)] truncate">
                      {st.usn ?? 'No USN'} • {st.email}
                    </span>
                  </div>

                  <div className="col-span-3 sm:col-span-3 text-xs font-mono">
                    <span className="font-bold text-[var(--text-primary)]">
                      {st.branch ?? '—'}
                    </span>
                    <span className="block text-[10px] text-[var(--text-secondary)]">
                      {st.semester ? `Sem ${st.semester}` : ''}
                      {st.gradYear ? ` • '${String(st.gradYear).slice(-2)}` : ''}
                    </span>
                  </div>

                  <div className="col-span-4 sm:col-span-4 flex items-center justify-end gap-3">
                    <div className="hidden sm:block w-28 bg-[var(--surface-secondary)] h-2 rounded-full overflow-hidden border border-[var(--border)]">
                      <div
                        className={`h-full ${cleared ? 'bg-emerald-600' : 'bg-[var(--accent)]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-right font-mono text-xs font-bold text-[var(--text-primary)]">
                      {st.activityPoints} <span className="text-[var(--text-secondary)] font-normal">/ 100</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
