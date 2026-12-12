import ConfirmModal from '../components/ConfirmModal';
import { useEffect, useState } from 'react';
import { ShieldCheck, Search, ShieldAlert, Plus } from 'lucide-react';
import {
  assignCoordinatorApi,
  fetchProctorCoordinators,
  getErrorMessage,
} from '../services/api';
import type { ProctorCandidate } from '../types';
import { useToast } from '../context/ToastContext';
import ClubFormModal from '../components/ClubFormModal';

export default function ProctorCoordinatorsPage() {
  const { showToast } = useToast();

  const [candidates, setCandidates] = useState<ProctorCandidate[]>([]);
  const [clubs, setClubs] = useState<Array<{ id: string; name: string; code: string }>>([]);
  const [selectedClub, setSelectedClub] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<'ALL' | 'COORDINATOR' | 'STUDENT'>('ALL');
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isCreateClubOpen, setIsCreateClubOpen] = useState(false);

  const [revokeTarget, setRevokeTarget] = useState<ProctorCandidate | null>(null);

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
  }, [searchQuery, revision]);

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
      setRevokeTarget(null);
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
      <div className="campus-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="p-1.5 rounded-lg bg-[var(--action)] text-white">
              <ShieldCheck size={16} />
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]">
              Manage Club Coordinators
            </h1>
          </div>
          <p className="text-xs font-mono text-[var(--text-secondary)]">
            Assign students to a specific club as Coordinators or revoke coordinator permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--text-secondary)] bg-[var(--surface-secondary)] px-3.5 py-2 border border-[var(--border)] rounded-full">
            <ShieldAlert size={14} className="text-amber-500 shrink-0" />
            <span>All role changes are logged in AuditLog</span>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateClubOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--action)] text-white text-xs font-semibold shadow-sm hover:opacity-95 whitespace-nowrap"
          >
            <Plus size={14} /> Create Club
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 font-mono text-xs font-bold">
          {(['ALL', 'COORDINATOR', 'STUDENT'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setFilterRole(r)}
              className={`px-3.5 py-1.5 rounded-full ${
                filterRole === r ? 'campus-chip-active shadow-sm' : 'campus-chip'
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
          <Search size={13} className="absolute left-3.5 top-2.5 text-[var(--text-secondary)]" />
          <input
            type="text"
            aria-label="Search name, USN, email…" placeholder="Search name, USN, email…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full text-xs font-mono campus-input rounded-full pl-9 pr-3 py-2"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-xl text-xs font-mono text-rose-800 dark:text-rose-300">
          {error}
          <button className="ml-3 underline" onClick={() => { setLoading(true); setRevision((n) => n + 1); }}>Retry</button>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-xs font-mono text-[var(--text-secondary)]">Loading roster…</div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {!error && !filtered.length && <p role="status">No people match this search.</p>}
          {filtered.map((item) => {
            const isCoord = item.role === 'COORDINATOR';
            return (
              <div
                key={item.id}
                className="campus-card p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-[var(--text-primary)]">{item.name}</h3>
                    {item.branch && (
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full border border-[var(--border)] bg-[var(--surface-secondary)] text-[var(--text-primary)]">
                        {item.branch}
                        {item.semester ? ` • Sem ${item.semester}` : ''}
                      </span>
                    )}
                    <span
                      className={`text-xs font-mono font-black px-2.5 py-0.5 rounded-full border ${
                        isCoord
                          ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30'
                          : 'bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border)]'
                      }`}
                    >
                      {item.role}
                    </span>
                  </div>

                  <div className="text-xs font-mono text-[var(--text-secondary)]">
                    {item.usn ?? 'No USN'} • {item.email}
                  </div>

                  {item.coordinatorOf && (
                    <div className="text-xs font-mono font-bold text-indigo-600 dark:text-indigo-300">
                      ↳ Assigned Club: {item.coordinatorOf.name} ({item.coordinatorOf.code})
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select aria-label={`Club for ${item.name}`}
                    value={selectedClub[item.id] ?? ''}
                    onChange={(e) =>
                      setSelectedClub((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="text-xs font-mono campus-input rounded-xl px-3 py-2"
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
                    className="px-4 py-2 text-xs font-mono font-bold rounded-full bg-[var(--action)] hover:opacity-95 text-white disabled:opacity-60"
                  >
                    {isCoord ? 'Update Club' : 'Assign Coordinator'}
                  </button>

                  {isCoord && (
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => setRevokeTarget(item)}
                      className="px-3.5 py-2 text-xs font-mono font-bold rounded-full border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-800 dark:text-rose-300 disabled:opacity-60"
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
      <ConfirmModal isOpen={!!revokeTarget} title="Revoke coordinator access?"
        description={`${revokeTarget?.name} will lose club management permissions immediately.`}
        confirmLabel="Revoke access" variant="danger" loading={!!busyId}
        onCancel={() => setRevokeTarget(null)}
        onConfirm={() => { if (revokeTarget) void handleRevoke(revokeTarget); }} />
      <ClubFormModal
        isOpen={isCreateClubOpen}
        onClose={() => setIsCreateClubOpen(false)}
        onSaved={() => {
          setRevision((n) => n + 1);
        }}
      />
    </div>
  );
}
