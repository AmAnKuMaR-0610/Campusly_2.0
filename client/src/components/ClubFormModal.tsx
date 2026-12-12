import { useEffect, useState } from 'react';
import { X, Building2 } from 'lucide-react';
import type { Club, ProctorCandidate } from '../types';
import {
  createClubApi,
  fetchProctorCoordinators,
  getErrorMessage,
  updateClubApi,
} from '../services/api';
import { useToast } from '../context/ToastContext';

interface ClubFormModalProps {
  isOpen: boolean;
  initialClub?: Club | null;
  onClose: () => void;
  onSaved: (club: Club, isEdit: boolean) => void;
}

const CLUB_CATEGORIES = [
  'Technical',
  'Cultural & Arts',
  'Media & Design',
  'Theatre',
  'Hardware/Motorsports',
  'Social Service',
  'Sports',
  'Entrepreneurship',
];

const THEME_PRESETS = [
  { key: 'protocol', label: 'Indigo Systems', accent: '#4F46E5', bg: 'from-slate-950 via-indigo-950 to-zinc-900' },
  { key: 'aero', label: 'Aerospace Radar', accent: '#0284C7', bg: 'from-slate-950 via-sky-950 to-cyan-950' },
  { key: 'bullz', label: 'Motorsport Amber', accent: '#D97706', bg: 'from-stone-950 via-amber-950 to-zinc-900' },
  { key: 'ninaad', label: 'Crimson Music', accent: '#E11D48', bg: 'from-rose-950 via-red-950 to-amber-950' },
  { key: 'fac', label: 'Coral Atelier', accent: '#FF5C35', bg: 'from-orange-950 via-rose-950 to-stone-900' },
  { key: 'falcons', label: 'Emerald Cinema', accent: '#15803D', bg: 'from-zinc-950 via-emerald-950 to-neutral-900' },
  { key: 'rotaract', label: 'Purple Outreach', accent: '#7C3AED', bg: 'from-purple-950 via-fuchsia-950 to-slate-900' },
];

export default function ClubFormModal(props: ClubFormModalProps) {
  if (!props.isOpen) return null;
  return (
    <ClubFormDialog
      key={props.initialClub?.id ?? 'new'}
      initialClub={props.initialClub}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  );
}

function ClubFormDialog({
  initialClub,
  onClose,
  onSaved,
}: Omit<ClubFormModalProps, 'isOpen'>) {
  const { showToast } = useToast();
  const isEdit = Boolean(initialClub);

  const [name, setName] = useState(initialClub?.name ?? '');
  const [code, setCode] = useState(initialClub?.code ?? '');
  const [category, setCategory] = useState(initialClub?.category ?? CLUB_CATEGORIES[0]);
  const [department, setDepartment] = useState(initialClub?.department ?? 'Campus-wide');
  const [summary, setSummary] = useState(initialClub?.summary ?? '');
  const [about, setAbout] = useState(initialClub?.about ?? '');
  const [established, setEstablished] = useState(
    initialClub?.established ? String(initialClub.established) : String(new Date().getFullYear())
  );
  const [memberCount, setMemberCount] = useState(
    initialClub?.memberCount ? String(initialClub.memberCount) : '25'
  );
  const [isRecruiting, setIsRecruiting] = useState(
    initialClub ? (initialClub.isRecruiting ?? initialClub.recruitmentStatus !== 'closed') : true
  );
  const [themeKey, setThemeKey] = useState(initialClub?.themeKey || THEME_PRESETS[0].key);
  const [flagshipsText, setFlagshipsText] = useState(
    (initialClub?.flagshipFests ?? []).join(', ')
  );
  const [coordinatorUserId, setCoordinatorUserId] = useState('');
  const [candidates, setCandidates] = useState<ProctorCandidate[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchProctorCoordinators()
      .then((res) => {
        if (active) setCandidates(res.candidates);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedTheme =
    THEME_PRESETS.find((t) => t.key === themeKey) ?? THEME_PRESETS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (code.trim().length < 2 || code.trim().length > 8) {
      setError('Club code/monogram must be 2–8 characters');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        category,
        department: department.trim() || 'Campus-wide',
        summary: summary.trim(),
        about: about.trim(),
        isRecruiting,
        established: established ? Number(established) : null,
        memberCount: memberCount ? Number(memberCount) : 25,
        themeKey: selectedTheme.key,
        accentColor: selectedTheme.accent,
        bgStyle: selectedTheme.bg,
        flagshipFests: flagshipsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        ...(coordinatorUserId ? { coordinatorUserId } : {}),
      };

      const saved = isEdit
        ? await updateClubApi(initialClub!.id, payload)
        : await createClubApi(payload);
      showToast(isEdit ? `Updated ${saved.name}` : `Created club ${saved.name}`, 'success');
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[var(--surface-secondary)] border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider">
            <Building2 size={16} className="text-[var(--accent)]" />
            <span>{isEdit ? 'Edit Club Details' : 'Create New Club'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full campus-btn-secondary"
          >
            <X size={14} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-3.5 text-xs font-mono">
          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl text-rose-600 dark:text-rose-300 font-bold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Club Name *</label>
              <input
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Quantum Computing Club"
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Code (2–8) *</label>
              <input
                required
                minLength={2}
                maxLength={8}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="QCC"
                className="w-full campus-input rounded-xl p-2.5 uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              >
                {CLUB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Department *</label>
              <input
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="CSE / Campus-wide"
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1 text-[var(--text-secondary)]">Short Description *</label>
            <textarea
              required
              minLength={5}
              maxLength={400}
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise summary shown on Clubs Directory cards..."
              className="w-full campus-input rounded-xl p-2.5"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-[var(--text-secondary)]">About / Dossier (Optional)</label>
            <textarea
              rows={2}
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Extended mission, lab access, or achievements..."
              className="w-full campus-input rounded-xl p-2.5"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Theme Preset</label>
              <select
                value={themeKey}
                onChange={(e) => setThemeKey(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              >
                {THEME_PRESETS.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Established Year</label>
              <input
                type="number"
                min={1900}
                max={2050}
                value={established}
                onChange={(e) => setEstablished(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Members</label>
              <input
                type="number"
                min={1}
                max={5000}
                value={memberCount}
                onChange={(e) => setMemberCount(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1 text-[var(--text-secondary)]">
              Flagship Events (comma-separated)
            </label>
            <input
              value={flagshipsText}
              onChange={(e) => setFlagshipsText(e.target.value)}
              placeholder="Hackathon X, Annual Summit"
              className="w-full campus-input rounded-xl p-2.5"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-[var(--text-secondary)]">
              Assign Coordinator (Optional)
            </label>
            <select
              value={coordinatorUserId}
              onChange={(e) => setCoordinatorUserId(e.target.value)}
              className="w-full campus-input rounded-xl p-2.5"
            >
              <option value="">No coordinator change / assign later</option>
              {candidates.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name} ({st.usn ?? st.email}) — {st.role}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center justify-between p-3 border border-[var(--border)] rounded-xl bg-[var(--surface-secondary)]/50 cursor-pointer">
            <span className="font-bold text-[var(--text-primary)]">Recruiting Open</span>
            <input
              type="checkbox"
              checked={isRecruiting}
              onChange={(e) => setIsRecruiting(e.target.checked)}
              className="accent-[var(--accent)] w-4 h-4"
            />
          </label>

          <div className="pt-2 flex justify-end gap-2 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full campus-btn-secondary font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-full bg-[var(--accent)] text-white font-bold disabled:opacity-50"
            >
              {saving ? 'Saving…' : isEdit ? 'Save Club Changes' : 'Create Club'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
