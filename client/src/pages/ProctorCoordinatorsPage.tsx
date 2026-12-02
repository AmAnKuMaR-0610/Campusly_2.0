import { useEffect, useState } from 'react';
import { ShieldCheck, Search, ShieldAlert } from 'lucide-react';
import {
  assignCoordinatorApi,
  fetchProctorCoordinators,
  getErrorMessage,
} from '../services/api';
import type { ProctorCandidate } from '../types';
import { useToast } from '../context/ToastContext';

export default function ProctorCoordinatorsPage() {
  const { showToast } = useToast();

  const [candidates, setCandidates] = useState<ProctorCandidate[]>([]);
  const [clubs, setClubs] = useState<Array<{ id: string; name: string; code: string }>>([]);
  const [selectedClub, setSelectedClub] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'ALL' | 'COORDINATOR' | 'STUDENT'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchProctorCoordinators(searchQuery)
      .then((res) => {
        if (!active) return;
        setCandidates(res.candidates);
        setClubs(res.clubs);
        const map: Record<string, string> = {};
        for (const c of res.candidates) {
          map[c.id] = c.coordinatorClubId ?? res.clubs[0]?.id ?? '';
        }
        setSelectedClub(map);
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
  }, [searchQuery]);

  const handleAssign = async (item: ProctorCandidate) => {
    const clubId = selectedClub[item.id] ?? clubs[0]?.id;
    if (!clubId) {
      showToast('Select a club first', 'error');
      return;
    }
    setBusyId(item.id);
    try {
      const updated = await assignCoordinatorApi(item.id, { role: 'COORDINATOR', clubId });
      setCandidates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast(
        `Assigned ${updated.name} as coordinator for ${updated.coordinatorOf?.name ?? 'club'}`,
        'success'
      );
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRevoke = async (item: ProctorCandidate) => {
    setBusyId(item.id);
    try {
      const updated = await assignCoordinatorApi(item.id, { role: 'STUDENT', clubId: null });
      setCandidates((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      showToast(`Revoked coordinator role for ${updated.name}`, 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = candidates.filter((item) => filterRole === 'ALL' || item.role === filterRole);

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFDF5] dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] p-5 shadow-[3px_3px_0px_#2b2622] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-[4px] bg-[#c2553a] text-white">
              <ShieldCheck size={16} />
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-ink dark:text-white">
              Manage Club Coordinators
            </h1>
          </div>
          <p className="text-xs font-mono text-zinc-500">
            Assign students to a specific club as Coordinators or revoke coordinator permissions.
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-600 bg-white dark:bg-zinc-800 px-3.5 py-2 border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622]">
          <ShieldAlert size={14} className="text-amber-600" />
          <span>All role changes are logged in AuditLog</span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          {(['ALL', 'COORDINATOR', 'STUDENT'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilterRole(r)}
              className={`px-3 py-1.5 rounded-[6px] border-[1.5px] ${
                filterRole === r
                  ? 'bg-ink text-white border-ink shadow-[2px_2px_0px_#2b2622]'
                  : 'bg-white text-ink border-ink/30 hover:border-ink'
              }`}
            >
              {r === 'ALL'
                ? `All (${candidates.length})`
                : r === 'COORDINATOR'
                ? `Coordinators (${candidates.filter((c) => c.role === 'COORDINATOR').length})`
                : `Students (${candidates.filter((c) => c.role === 'STUDENT').length})`}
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

      {loading ? (
        <div className="p-8 text-center text-xs font-mono text-zinc-500">Loading roster…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filtered.map((item) => {
            const isCoord = item.role === 'COORDINATOR';
            return (
              <div
                key={item.id}
                className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] p-4 sm:p-5 shadow-[3px_3px_0px_#2b2622] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-black text-sm text-ink dark:text-white">{item.name}</h3>
                    {item.branch && (
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border bg-zinc-100 dark:bg-zinc-800">
                        {item.branch}
                        {item.semester ? ` • Sem ${item.semester}` : ''}
                      </span>
                    )}
                    <span
                      className={`text-[10px] font-mono font-black px-2 py-0.5 rounded-[4px] border ${
                        isCoord
                          ? 'bg-emerald-100 text-emerald-900 border-emerald-400'
                          : 'bg-zinc-100 text-zinc-600 border-zinc-300'
                      }`}
                    >
                      {item.role}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-zinc-500">
                    {item.usn ?? 'No USN'} • {item.email}
                  </div>

                  {item.coordinatorOf && (
                    <div className="text-[11px] font-mono font-bold text-indigo-700 dark:text-indigo-300">
                      ↳ Assigned Club: {item.coordinatorOf.name} ({item.coordinatorOf.code})
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={selectedClub[item.id] ?? ''}
                    onChange={(e) =>
                      setSelectedClub((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="text-xs font-mono border-[1.5px] border-ink rounded-[6px] px-2.5 py-2 bg-canvas dark:bg-zinc-800"
                  >
                    {clubs.map((cl) => (
                      <option key={cl.id} value={cl.id}>
                        {cl.name} ({cl.code})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={busyId === item.id}
                    onClick={() => handleAssign(item)}
                    className="px-3.5 py-2 text-xs font-mono font-bold rounded-[6px] border-[1.5px] border-ink bg-[#c2553a] hover:bg-[#a83f26] text-white shadow-[2px_2px_0px_#2b2622] disabled:opacity-60"
                  >
                    {isCoord ? 'Update Club' : 'Assign Coordinator'}
                  </button>

                  {isCoord && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => handleRevoke(item)}
                      className="px-3.5 py-2 text-xs font-mono font-bold rounded-[6px] border-[1.5px] border-rose-600 bg-rose-50 hover:bg-rose-100 text-rose-700 disabled:opacity-60"
                    >
                      Revoke
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
