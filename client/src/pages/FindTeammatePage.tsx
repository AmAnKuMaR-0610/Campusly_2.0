import Dialog from '../components/Dialog';
import Pagination from '../components/Pagination';
import { useCallback, useEffect, useState } from 'react';
import { Plus, MessageSquare, Sparkles, Filter, Trash2, Copy, X } from 'lucide-react';
import {
  createSquadApi,
  closeSquadApi,
  deleteSquadApi,
  fetchEvents,
  fetchSquads,
  getErrorMessage,
} from '../services/api';
import type { CampusEvent, SquadCategory, SquadListing } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import ConfirmModal from '../components/ConfirmModal';

export default function FindTeammatePage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [squads, setSquads] = useState<SquadListing[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showPostModal, setShowPostModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newEvent, setNewEvent] = useState('');
  const [newCategory, setNewCategory] = useState<SquadCategory>('hackathon');
  const [newSkills, setNewSkills] = useState('');
  const [newSlots, setNewSlots] = useState(1);
  const [newContact, setNewContact] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SquadListing | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [squadRows, eventRows] = await Promise.all([fetchSquads(filter, page), fetchEvents()]);
      setSquads(squadRows.squads);
      setTotalPages(squadRows.totalPages);
      if (page > squadRows.totalPages) setPage(squadRows.totalPages);
      setEvents(eventRows);
      if (!newEvent && eventRows.length > 0) {
        setNewEvent(eventRows[0].title);
      }
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filter, newEvent, page]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSquads(filter, page), fetchEvents()])
      .then(([squadRows, eventRows]) => {
        if (!active) return;
        setSquads(squadRows.squads);
        setTotalPages(squadRows.totalPages);
        if (page > squadRows.totalPages) setPage(squadRows.totalPages);
        setEvents(eventRows);
        setNewEvent((prev) => prev || eventRows[0]?.title || '');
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
  }, [filter, page]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const created = await createSquadApi({
        eventName: newEvent.trim() || 'Campus Hackathon',
        category: newCategory,
        title: newTitle.trim(),
        skillsNeeded: newSkills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        slotsOpen: Number(newSlots),
        contact: newContact.trim(),
      });
      if (page === 1 && (filter === 'all' || filter === created.category)) await loadData();
      else { setFilter(created.category); setPage(1); }
      showToast('Squad callout published!', 'success');
      setShowPostModal(false);
      setNewTitle('');
      setNewSkills('');
      setNewContact('');
      setNewSlots(1);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSquad = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSquadApi(deleteTarget.id);
      await loadData();
      showToast('Squad post deleted', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const closeRequest = async (id: string) => {
    try {
      await closeSquadApi(id);
      showToast('Request closed. Your team is full.', 'success');
      await loadData();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCopyContact = async (squad: SquadListing) => {
    try {
      await navigator.clipboard.writeText(squad.contact);
      showToast(`Copied ${squad.author}'s contact (${squad.contact}) to clipboard!`, 'success');
    } catch {
      showToast(`Connect with ${squad.author} at ${squad.contact}`, 'info');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Find Teammates &amp; Squads
          </h1>
          <p className="text-xs text-[var(--text-secondary)] font-mono mt-1">
            Connect with BMSCE peers for hackathons, paper presentations, and tech teams.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPostModal(true)}
          className="bg-[var(--action)] hover:opacity-95 text-white font-semibold text-xs px-4 py-2.5 rounded-full shadow-sm flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus size={14} /> Post Squad Request
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-mono font-bold text-[var(--text-secondary)] flex items-center gap-1 mr-1 shrink-0">
          <Filter size={12} /> Filter:
        </span>
        {['all', 'hackathon', 'design', 'robotics', 'paper'].map((cat) => (
          <button
            key={cat}
            type="button"
            aria-pressed={filter === cat}
            onClick={() => { setFilter(cat); setPage(1); }}
            className={`text-xs font-semibold px-4 py-1.5 rounded-full capitalize shrink-0 ${
              filter === cat ? 'campus-chip-active shadow-sm' : 'campus-chip'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 campus-card animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-500/10 border border-rose-500/40 rounded-[14px] text-xs font-mono text-rose-800 dark:text-rose-300 font-bold flex justify-between">
          <span>Could not load squads: {error}</span>
          <button onClick={loadData} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && squads.length === 0 && (
        <div className="campus-card p-8 text-center text-xs font-mono text-[var(--text-secondary)]">
          No open squad requests in this category yet. Be the first to post!
        </div>
      )}

      {/* Squad Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {squads.map((squad) => {
          const canDelete = user?.id === squad.authorId || user?.role === 'PROCTOR';
          return (
            <div
              key={squad.id}
              className="campus-card p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-mono font-bold uppercase bg-indigo-500/15 border border-indigo-500/30 rounded-full px-2.5 py-0.5 text-indigo-700 dark:text-indigo-300 truncate">
                    {squad.eventName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-xs font-mono font-bold text-amber-800 dark:text-amber-300 bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 rounded-full">
                      {squad.slotsOpen} Slot{squad.slotsOpen > 1 ? 's' : ''} Open
                    </span>
                    {user?.id === squad.authorId && (
                      <button type="button" className="campus-btn-secondary rounded-lg px-2 py-1 text-xs"
                        onClick={() => void closeRequest(squad.id)}>Team full</button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        title="Delete squad request"
                        onClick={() => setDeleteTarget(squad)}
                        className="p-1.5 border border-[var(--border)] rounded-lg hover:border-rose-500 hover:bg-rose-500/10 text-rose-800 dark:text-rose-400"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-display font-bold text-base mt-2 mb-1 text-[var(--text-primary)]">
                  {squad.title}
                </h3>
                <p className="text-xs font-mono text-[var(--text-secondary)]">
                  Posted by <strong className="text-[var(--text-primary)]">{squad.author}</strong>
                  {squad.branch ? ` (${squad.branch})` : ''} •{' '}
                  <span className="uppercase">{squad.category}</span>
                </p>

                {squad.skillsNeeded.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {squad.skillsNeeded.map((skill, i) => (
                      <span
                        key={i}
                        className="text-xs font-mono border border-[var(--border)] rounded-full px-2.5 py-0.5 bg-[var(--surface-secondary)] text-[var(--text-primary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-[var(--border)] flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-semibold bg-[var(--surface-secondary)] text-[var(--text-primary)] px-2.5 py-1 border border-[var(--border)] rounded-lg truncate">
                  Contact: {squad.contact}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyContact(squad)}
                  className="campus-btn-dark font-mono text-xs font-bold px-3.5 py-1.5 rounded-full flex items-center gap-1.5 shrink-0"
                >
                  <MessageSquare size={12} />
                  <span>Copy Contact</span>
                  <Copy size={11} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      {/* Post Request Modal */}
      {showPostModal && (
        <Dialog label="Post a squad request"
          className="fixed inset-0 bg-black/55 backdrop-blur-xs z-[60] flex items-center justify-center p-4"
          onDismiss={() => setShowPostModal(false)}
        >
          <div
            className="bg-[var(--surface)] text-[var(--text-primary)] border border-[var(--border)] rounded-[20px] shadow-2xl p-6 max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-[var(--accent)]" />
                <h2 className="font-display text-lg font-bold">Post Squad / Teammate Callout</h2>
              </div>
              <button aria-label="Close"
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-1.5 rounded-full campus-btn-secondary"
              >
                <X size={14} />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)] font-mono mb-4">
              Find partners with complementary skills for upcoming events.
            </p>

            <form onSubmit={handleCreatePost} className="space-y-4 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="findteammatepage-target-event" className="block font-bold mb-1">Target Event *</label>
                  <select id="findteammatepage-target-event"
                    value={newEvent}
                    onChange={(e) => setNewEvent(e.target.value)}
                    className="w-full campus-input rounded-xl p-2.5"
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.title}>
                        {ev.title}
                      </option>
                    ))}
                    <option value="Open / Independent Project">Open / Independent Project</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="findteammatepage-category" className="block font-bold mb-1">Category *</label>
                  <select id="findteammatepage-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as SquadCategory)}
                    className="w-full campus-input rounded-xl p-2.5"
                  >
                    <option value="hackathon">Hackathon</option>
                    <option value="design">Design</option>
                    <option value="robotics">Robotics / Hardware</option>
                    <option value="paper">Paper Presentation</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="findteammatepage-pitch-what-are-you-looking-for" className="block font-bold mb-1">
                  Pitch / What are you looking for? *
                </label>
                <input id="findteammatepage-pitch-what-are-you-looking-for"
                  type="text"
                  required
                  minLength={5}
                  placeholder="e.g., Need UI designer with Figma experience"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>

              <div>
                <label htmlFor="findteammatepage-skills-needed-comma-separated" className="block font-bold mb-1">Skills Needed (comma-separated)</label>
                <input id="findteammatepage-skills-needed-comma-separated"
                  type="text"
                  placeholder="React, Python, Figma, Circuit Design"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  className="w-full campus-input rounded-xl p-2.5"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="findteammatepage-slots-open" className="block font-bold mb-1">Slots Open *</label>
                  <input id="findteammatepage-slots-open"
                    type="number"
                    required
                    min={1}
                    max={10}
                    value={newSlots}
                    onChange={(e) => setNewSlots(Number(e.target.value))}
                    className="w-full campus-input rounded-xl p-2.5"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="findteammatepage-discord-telegram-phone" className="block font-bold mb-1">Discord / Telegram / Phone *</label>
                  <input id="findteammatepage-discord-telegram-phone"
                    type="text"
                    required
                    minLength={2}
                    placeholder="@yourhandle or +91 98765 43210"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    className="w-full campus-input rounded-xl p-2.5"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="flex-1 campus-btn-secondary font-bold py-2.5 rounded-full"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-[var(--action)] hover:opacity-95 text-white font-bold py-2.5 rounded-full disabled:opacity-60"
                >
                  {submitting ? 'Publishing…' : 'Publish Callout'}
                </button>
              </div>
            </form>
          </div>
        </Dialog>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Squad Request"
        description={`Remove "${deleteTarget?.title}" from the Find Teammate board?`}
        confirmLabel="Delete"
        variant="danger"
        loading={deleting}
        onConfirm={handleDeleteSquad}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
