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
      <div className="bg-[#FFFDF5] dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] p-5 shadow-[3px_3px_0px_#2b2622] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-[4px] bg-indigo-600 text-white">
              <GraduationCap size={16} />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-ink dark:text-white">
              Student Directory &amp; Activity Ledger
            </h1>
          </div>
          <p className="text-xs font-mono text-zinc-500">
            Track 100 AICTE activity point progress across batches and departments.
          </p>
        </div>

        <div className="text-xs font-mono bg-white dark:bg-zinc-800 px-3.5 py-2 border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] shrink-0">
          Showing: <strong className="text-indigo-700">{students.length} Students</strong>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {branches.map((br) => (
            <button
              key={br}
              type="button"
              onClick={() => setBranchFilter(br)}
              className={`text-xs font-mono font-bold px-3 py-1.5 rounded-[6px] border-[1.5px] shrink-0 ${
                branchFilter === br
                  ? 'bg-ink text-white border-ink shadow-[2px_2px_0px_#2b2622]'
                  : 'bg-white text-ink border-ink/30 hover:border-ink'
              }`}
            >
              {br}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search size={13} className="absolute left-3 top-2.5 text-zinc-400" />
          <input
            type="text"
            placeholder="Search name, USN, email…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-mono border-[1.5px] border-ink rounded-[6px] pl-8 pr-3 py-1.5 bg-white dark:bg-zinc-900 shadow-[1.5px_1.5px_0px_#2b2622]"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900">
          {error}
        </div>
      )}

      <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] overflow-hidden">
        <div className="grid grid-cols-12 px-5 py-3 text-[11px] font-mono font-bold text-zinc-500 uppercase tracking-wider bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink">
          <div className="col-span-5 sm:col-span-5">Student</div>
          <div className="col-span-3 sm:col-span-3">Department</div>
          <div className="col-span-4 sm:col-span-4 text-right">Activity Points / 100</div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-mono text-zinc-500">Loading students…</div>
        ) : students.length === 0 ? (
          <div className="p-8 text-center text-xs font-mono text-zinc-500">
            No students match this filter.
          </div>
        ) : (
          <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {students.map((st) => {
              const pct = Math.min(100, st.activityPoints);
              const cleared = st.activityPoints >= 100;
              return (
                <div
                  key={st.id}
                  className="grid grid-cols-12 px-5 py-3.5 items-center hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                >
                  <div className="col-span-5 sm:col-span-5 min-w-0 pr-2">
                    <div className="flex items-center gap-2">
                      <strong className="text-xs font-bold text-ink dark:text-zinc-100 truncate">
                        {st.name}
                      </strong>
                      {st.role === 'COORDINATOR' && st.coordinatorClub && (
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                          {st.coordinatorClub.code} Coord
                        </span>
                      )}
                    </div>
                    <span className="block text-[11px] font-mono text-zinc-500 truncate">
                      {st.usn ?? 'No USN'} • {st.email}
                    </span>
                  </div>

                  <div className="col-span-3 sm:col-span-3 text-xs font-mono">
                    <span className="font-bold text-ink dark:text-zinc-200">
                      {st.branch ?? '—'}
                    </span>
                    <span className="block text-[10px] text-zinc-500">
                      {st.semester ? `Sem ${st.semester}` : ''}
                      {st.gradYear ? ` • '${String(st.gradYear).slice(-2)}` : ''}
                    </span>
                  </div>

                  <div className="col-span-4 sm:col-span-4 flex items-center justify-end gap-3">
                    <div className="hidden sm:block w-28 bg-zinc-200 dark:bg-zinc-800 h-2 rounded-[2px] overflow-hidden border border-ink/20">
                      <div
                        className={`h-full ${cleared ? 'bg-emerald-600' : 'bg-[#c2553a]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="text-right font-mono text-xs font-bold">
                      {st.activityPoints} <span className="text-zinc-400 font-normal">/ 100</span>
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
