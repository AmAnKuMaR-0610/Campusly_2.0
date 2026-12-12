import { useRef, useState } from 'react';
import { X, CalendarPlus, Save, Send, UploadCloud } from 'lucide-react';
import type { CampusEvent, Club, EventCategory } from '../types';
import {
  createEventApi,
  getErrorMessage,
  resolveAssetUrl,
  updateEventApi,
  uploadEventPosterApi,
} from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatFileSize, validatePosterFile } from '../utils/fileValidation';

interface EventFormModalProps {
  isOpen: boolean;
  initialEvent?: CampusEvent | null;
  clubs: Club[];
  onClose: () => void;
  onSaved: (event: CampusEvent, isEdit: boolean) => void;
}

const POSTER_PRESETS = [
  { label: 'Indigo / Violet (Tech)', value: 'from-blue-600 via-indigo-600 to-violet-800' },
  { label: 'Sunset / Rose (Cultural)', value: 'from-orange-500 via-rose-500 to-amber-600' },
  { label: 'Amber / Flame (Hardware)', value: 'from-amber-500 via-orange-600 to-yellow-600' },
  { label: 'Emerald / Teal (Sports)', value: 'from-emerald-600 via-teal-700 to-zinc-900' },
  { label: 'Crimson / Pink (Social)', value: 'from-rose-600 via-pink-600 to-red-700' },
  { label: 'Cyan / Slate (Engineering)', value: 'from-sky-600 via-cyan-700 to-slate-900' },
];

const toInputDateTime = (iso?: string) => (iso ? iso.slice(0, 16) : '');

export default function EventFormModal(props: EventFormModalProps) {
  if (!props.isOpen) return null;
  return (
    <EventFormDialog
      key={props.initialEvent?.id ?? 'new'}
      initialEvent={props.initialEvent}
      clubs={props.clubs}
      onClose={props.onClose}
      onSaved={props.onSaved}
    />
  );
}

function EventFormDialog({
  initialEvent,
  clubs,
  onClose,
  onSaved,
}: Omit<EventFormModalProps, 'isOpen'>) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isEdit = !!initialEvent;
  const firstCoord = initialEvent?.coordinators?.[0];

  const lockedClubId =
    user?.role === 'COORDINATOR' && user.coordinatorClubId ? user.coordinatorClubId : null;

  const [title, setTitle] = useState(initialEvent?.title ?? '');
  const [clubId, setClubId] = useState(
    lockedClubId ?? initialEvent?.clubId ?? clubs[0]?.id ?? ''
  );
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category ?? 'technical');
  const [shortDesc, setShortDesc] = useState(initialEvent?.shortDesc ?? '');
  const [fullDesc, setFullDesc] = useState(initialEvent?.fullDesc ?? '');
  const [venue, setVenue] = useState(initialEvent?.venue ?? '');
  const [startTime, setStartTime] = useState(() =>
    initialEvent
      ? toInputDateTime(initialEvent.startTimeIso)
      : `${new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)}T10:00`
  );
  const [endTime, setEndTime] = useState(() =>
    initialEvent
      ? toInputDateTime(initialEvent.endTimeIso)
      : `${new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)}T13:00`
  );
  const [points, setPoints] = useState(
    initialEvent?.proposedPoints ?? initialEvent?.points ?? 10
  );
  const [totalSeats, setTotalSeats] = useState(initialEvent?.totalSeats ?? 60);
  const [eligibility, setEligibility] = useState(
    initialEvent?.eligibility ?? 'Open to all BMSCE students'
  );
  const [entryFee, setEntryFee] = useState(initialEvent?.entryFee ?? 'Free Entry');
  const [posterBg, setPosterBg] = useState(initialEvent?.posterBg || POSTER_PRESETS[0].value);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [posterPreview, setPosterPreview] = useState<string | null>(
    resolveAssetUrl(initialEvent?.posterUrl)
  );
  const [posterCleared, setPosterCleared] = useState(false);
  const posterInputRef = useRef<HTMLInputElement>(null);
  const [prereqsText, setPrereqsText] = useState(
    initialEvent ? (initialEvent.prerequisites ?? []).join('\n') : 'College ID card mandatory'
  );
  const [coordName, setCoordName] = useState(firstCoord?.name ?? user?.name ?? '');
  const [coordRole, setCoordRole] = useState(firstCoord?.role ?? 'Student Coordinator');
  const [coordContact, setCoordContact] = useState(firstCoord?.contact ?? user?.email ?? '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const effectiveClubId = lockedClubId || clubId || clubs[0]?.id || '';

  const handlePosterPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validatePosterFile(file);
    if (validationErr) {
      setError(validationErr);
      e.target.value = '';
      return;
    }
    setError('');
    setPosterCleared(false);
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
  };

  const clearPosterSelection = () => {
    setPosterFile(null);
    setPosterPreview(null);
    setPosterCleared(true);
    setError('');
    if (posterInputRef.current) posterInputRef.current.value = '';
  };

  const saveEvent = async (submitForApproval: boolean) => {
    setError('');
    if (!effectiveClubId) {
      setError('Please select a host club');
      return;
    }
    if (!title.trim() || !shortDesc.trim() || !fullDesc.trim() || !venue.trim()) {
      setError('Please fill in all required event details');
      return;
    }
    if (!startTime || !endTime || endTime <= startTime) {
      setError('End time must be after start time');
      return;
    }

    const payload = {
      title: title.trim(),
      clubId: effectiveClubId,
      category,
      shortDesc: shortDesc.trim(),
      fullDesc: fullDesc.trim(),
      venue: venue.trim(),
      startTime: `${startTime}:00`,
      endTime: `${endTime}:00`,
      points: Number(points),
      totalSeats: Number(totalSeats),
      eligibility: eligibility.trim(),
      entryFee: entryFee.trim() || 'Free Entry',
      posterBg,
      ...(posterCleared && !posterFile ? { posterUrl: null } : {}),
      prerequisites: prereqsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      coordinators: coordName.trim()
        ? [
            {
              name: coordName.trim(),
              role: coordRole.trim() || 'Coordinator',
              contact: coordContact.trim() || 'campus@bmsce.ac.in',
            },
          ]
        : initialEvent?.coordinators ?? [],
      submit: submitForApproval,
    };

    setSubmitting(true);
    try {
      let saved = isEdit
        ? await updateEventApi(initialEvent!.id, payload)
        : await createEventApi(payload);

      if (posterFile) {
        saved = await uploadEventPosterApi(saved.id, posterFile);
      }

      showToast(
        submitForApproval
          ? 'Event submitted to Proctor for approval'
          : isEdit
          ? 'Event changes saved'
          : 'Event saved as draft',
        'success'
      );
      onSaved(saved, isEdit);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[var(--surface-secondary)] border-b border-[var(--border)] px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            <CalendarPlus size={16} className="text-[var(--accent)]" />
            <span>{isEdit ? 'Edit Club Event' : 'Create Club Event'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full campus-btn-secondary"
          >
            <X size={14} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveEvent(false);
          }}
          className="p-5 overflow-y-auto space-y-4 text-xs font-mono"
        >
          {isEdit && initialEvent?.status === 'APPROVED' && user?.role === 'COORDINATOR' && (
            <div className="p-3 bg-amber-500/12 border border-amber-500/35 rounded-xl text-amber-800 dark:text-amber-300 text-[11px]">
              Note: Editing schedule, venue, or proposed points on an approved event sends it back to
              <strong> PENDING</strong> for Proctor re-approval.
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-500/10 border border-rose-500/40 rounded-xl text-rose-600 dark:text-rose-300 font-bold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Event Title *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                placeholder="e.g., BMSCE AI Systems Workshop"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Organizing Club *</label>
              {lockedClubId ? (
                <div className="w-full campus-input rounded-xl p-2.5 flex items-center justify-between gap-2 opacity-90 cursor-not-allowed">
                  <span className="font-semibold truncate">
                    {clubs.find((c) => c.id === lockedClubId)?.name ?? user?.coordinatorClub?.name}{' '}
                    ({clubs.find((c) => c.id === lockedClubId)?.code ?? user?.coordinatorClub?.code})
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--accent-light)] text-[var(--accent)] shrink-0">
                    Fixed to your club
                  </span>
                </div>
              ) : (
                <select
                  required
                  value={effectiveClubId}
                  onChange={(e) => setClubId(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                >
                  {clubs.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.code})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full campus-input rounded-xl p-2.5"
              >
                <option value="technical">Technical</option>
                <option value="cultural">Cultural &amp; Arts</option>
                <option value="hardware">Hardware &amp; FSAE</option>
                <option value="sports">Sports &amp; Athletics</option>
                <option value="volunteering">Volunteering</option>
                <option value="recruitment">Club Recruitment</option>
              </select>
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Start Date &amp; Time (IST) *</label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">End Date &amp; Time (IST) *</label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Venue *</label>
              <input
                type="text"
                required
                placeholder="e.g., Auditorium 1, Platinum Block"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1 text-[var(--text-secondary)]">Total Seats *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={100000}
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(Number(e.target.value))}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-[var(--text-secondary)]">Proposed Points (0–50)</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={50}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Eligibility *</label>
              <input
                type="text"
                required
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">Entry Fee</label>
              <input
                type="text"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                className="w-full campus-input rounded-xl p-2.5"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1 text-[var(--text-secondary)]">Short Summary * (max 300 chars)</label>
            <input
              type="text"
              required
              maxLength={300}
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="w-full campus-input rounded-xl p-2.5"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-[var(--text-secondary)]">Full Description *</label>
            <textarea
              required
              rows={3}
              value={fullDesc}
              onChange={(e) => setFullDesc(e.target.value)}
              className="w-full campus-input rounded-xl p-2.5"
            />
          </div>

          {/* Poster Upload + Gradient Fallback */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1 text-[var(--text-secondary)]">
                Event Poster (JPG/PNG/WebP • Max 2 MB)
              </label>
              <label className="flex items-center justify-center gap-2 p-3 border border-dashed border-[var(--border)] rounded-xl bg-[var(--surface-secondary)] text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent)] transition-colors">
                <UploadCloud size={15} className="text-[var(--accent)] shrink-0" />
                <span className="truncate">
                  {posterFile ? posterFile.name : 'Upload poster image…'}
                </span>
                <input
                  ref={posterInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePosterPick}
                  className="hidden"
                />
              </label>
              {(posterFile || posterPreview) && (
                <div className="mt-2 space-y-2">
                  <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border)] text-[11px]">
                    <span className="truncate">
                      {posterFile
                        ? `${posterFile.name} (${formatFileSize(posterFile.size)})`
                        : 'Current uploaded poster'}
                    </span>
                    <button
                      type="button"
                      onClick={clearPosterSelection}
                      aria-label="Remove poster"
                      className="p-0.5 rounded-full hover:bg-[var(--surface)] text-[var(--text-secondary)] hover:text-rose-600 shrink-0"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  {posterPreview && (
                    <img
                      src={posterPreview}
                      alt="Poster preview"
                      className="h-24 w-full object-cover rounded-xl border border-[var(--border)]"
                    />
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-bold mb-1 text-[var(--text-secondary)]">Fallback Gradient</label>
                <select
                  value={posterBg}
                  onChange={(e) => setPosterBg(e.target.value)}
                  className="w-full campus-input rounded-xl p-2"
                >
                  {POSTER_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1 text-[var(--text-secondary)]">Prerequisites (1 per line)</label>
                <textarea
                  rows={2}
                  value={prereqsText}
                  onChange={(e) => setPrereqsText(e.target.value)}
                  className="w-full campus-input rounded-xl p-2"
                />
              </div>
            </div>
          </div>

          <div className="p-3 border border-[var(--border)] rounded-xl bg-[var(--surface-secondary)]/50">
            <span className="block font-bold uppercase text-[10px] text-[var(--text-secondary)] mb-2">
              Primary Coordinator Contact
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Name"
                value={coordName}
                onChange={(e) => setCoordName(e.target.value)}
                className="campus-input rounded-lg p-2"
              />
              <input
                type="text"
                placeholder="Role"
                value={coordRole}
                onChange={(e) => setCoordRole(e.target.value)}
                className="campus-input rounded-lg p-2"
              />
              <input
                type="text"
                placeholder="Email or Phone"
                value={coordContact}
                onChange={(e) => setCoordContact(e.target.value)}
                className="campus-input rounded-lg p-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full campus-btn-secondary font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-full campus-btn-dark font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Save size={14} /> {submitting ? 'Saving…' : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => saveEvent(true)}
              className="px-5 py-2 bg-[var(--accent)] hover:opacity-95 text-white rounded-full font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Send size={14} /> {submitting ? 'Submitting…' : 'Save & Submit for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
