import { useState } from 'react';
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
    if (file.size > 2 * 1024 * 1024) {
      setError('Poster image must be 2 MB or smaller');
      e.target.value = '';
      return;
    }
    setError('');
    setPosterFile(file);
    setPosterPreview(URL.createObjectURL(file));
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
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-canvas dark:bg-zinc-800 border-b-[1.5px] border-ink px-5 py-3.5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-ink dark:text-zinc-100">
            <CalendarPlus size={16} className="text-[#c2553a]" />
            <span>{isEdit ? 'Edit Club Event' : 'Create Club Event'}</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-[4px] border border-ink bg-white dark:bg-zinc-700 text-ink dark:text-zinc-100"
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
            <div className="p-3 bg-amber-50 border border-amber-400 rounded-[6px] text-amber-950 text-[11px]">
              Note: Editing schedule, venue, or proposed points on an approved event sends it back to
              <strong> PENDING</strong> for Proctor re-approval.
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-rose-900 font-bold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Event Title *</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                placeholder="e.g., BMSCE AI Systems Workshop"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Organizing Club *</label>
              <select
                required
                disabled={Boolean(lockedClubId)}
                value={effectiveClubId}
                onChange={(e) => setClubId(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100 disabled:opacity-75"
              >
                {clubs.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Category *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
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
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Start Date &amp; Time (IST) *</label>
              <input
                type="datetime-local"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">End Date &amp; Time (IST) *</label>
              <input
                type="datetime-local"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Venue *</label>
              <input
                type="text"
                required
                placeholder="e.g., Auditorium 1, Platinum Block"
                value={venue}
                onChange={(e) => setVenue(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Total Seats *</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={100000}
                  value={totalSeats}
                  onChange={(e) => setTotalSeats(Number(e.target.value))}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Proposed Points (0–50)</label>
                <input
                  type="number"
                  required
                  min={0}
                  max={50}
                  value={points}
                  onChange={(e) => setPoints(Number(e.target.value))}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Eligibility *</label>
              <input
                type="text"
                required
                value={eligibility}
                onChange={(e) => setEligibility(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Entry Fee</label>
              <input
                type="text"
                value={entryFee}
                onChange={(e) => setEntryFee(e.target.value)}
                className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Short Summary * (max 300 chars)</label>
            <input
              type="text"
              required
              maxLength={300}
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
            />
          </div>

          <div>
            <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Full Description *</label>
            <textarea
              required
              rows={3}
              value={fullDesc}
              onChange={(e) => setFullDesc(e.target.value)}
              className="w-full border-[1.5px] border-ink rounded-[4px] p-2.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
            />
          </div>

          {/* Poster Upload + Gradient Fallback */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1 text-ink dark:text-zinc-200">
                Event Poster (JPG/PNG/WebP • Max 2 MB)
              </label>
              <label className="flex items-center justify-center gap-2 p-3 border-[1.5px] border-dashed border-ink rounded-[6px] bg-canvas dark:bg-zinc-800 cursor-pointer hover:bg-zinc-100">
                <UploadCloud size={15} className="text-[#c2553a]" />
                <span className="truncate">{posterFile ? posterFile.name : 'Upload poster image…'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePosterPick}
                  className="hidden"
                />
              </label>
              {posterPreview && (
                <img
                  src={posterPreview}
                  alt="Poster preview"
                  className="mt-2 h-24 w-full object-cover rounded-[4px] border border-ink"
                />
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Fallback Gradient</label>
                <select
                  value={posterBg}
                  onChange={(e) => setPosterBg(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                >
                  {POSTER_PRESETS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1 text-ink dark:text-zinc-200">Prerequisites (1 per line)</label>
                <textarea
                  rows={2}
                  value={prereqsText}
                  onChange={(e) => setPrereqsText(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-100"
                />
              </div>
            </div>
          </div>

          <div className="p-3 border border-zinc-200 dark:border-zinc-700 rounded-[6px] bg-zinc-50 dark:bg-zinc-800/40">
            <span className="block font-bold uppercase text-[10px] text-zinc-500 mb-2">
              Primary Coordinator Contact
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="Name"
                value={coordName}
                onChange={(e) => setCoordName(e.target.value)}
                className="border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
              />
              <input
                type="text"
                placeholder="Role"
                value={coordRole}
                onChange={(e) => setCoordRole(e.target.value)}
                className="border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
              />
              <input
                type="text"
                placeholder="Email or Phone"
                value={coordContact}
                onChange={(e) => setCoordContact(e.target.value)}
                className="border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border-[1.5px] border-ink rounded-[6px] bg-white dark:bg-zinc-800 font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 border-[1.5px] border-ink rounded-[6px] bg-[#F7F6F2] text-[#2b2622] font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Save size={14} /> {submitting ? 'Saving…' : 'Save Draft'}
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => saveEvent(true)}
              className="px-4 py-2 bg-[#c2553a] hover:bg-[#a83f26] text-white border-[1.5px] border-ink rounded-[6px] shadow-[2px_2px_0px_#2b2622] font-bold flex items-center gap-1.5 disabled:opacity-60"
            >
              <Send size={14} /> {submitting ? 'Submitting…' : 'Save & Submit for Approval'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
