import { useCallback, useEffect, useState } from 'react';
import { Plus, MessageSquare, Sparkles, Filter, Trash2, Copy, X } from 'lucide-react';
import {
  createSquadApi,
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
      const [squadRows, eventRows] = await Promise.all([fetchSquads(filter), fetchEvents()]);
      setSquads(squadRows);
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
  }, [filter, newEvent]);

  useEffect(() => {
    let active = true;
    Promise.all([fetchSquads(filter), fetchEvents()])
      .then(([squadRows, eventRows]) => {
        if (!active) return;
        setSquads(squadRows);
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
  }, [filter]);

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
      setSquads((prev) => [created, ...prev]);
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
      setSquads((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      showToast('Squad post deleted', 'info');
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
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
          <h1 className="text-2xl font-black tracking-tight text-ink dark:text-zinc-100">
            Find Teammates & Squads
          </h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Connect with BMSCE peers for hackathons, paper presentations, and tech teams.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPostModal(true)}
          className="bg-[#c2553a] hover:bg-[#a83f26] text-white font-mono text-xs font-bold px-4 py-2.5 rounded-[6px] border-[1.5px] border-ink shadow-[3px_3px_0px_#2b2622] flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus size={14} /> Post Squad Request
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-xs font-mono font-bold text-zinc-500 flex items-center gap-1 mr-1 shrink-0">
          <Filter size={12} /> Filter:
        </span>
        {['all', 'hackathon', 'design', 'robotics', 'paper'].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilter(cat)}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border-[1.5px] border-ink capitalize transition-all shrink-0 ${
              filter === cat
                ? 'bg-ink text-white shadow-[2px_2px_0px_#2b2622]'
                : 'bg-white text-ink hover:bg-zinc-100'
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
              className="h-44 bg-white dark:bg-zinc-900 border border-zinc-300 rounded-[6px] animate-pulse"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="p-4 bg-rose-50 border-[1.5px] border-rose-500 rounded-[6px] text-xs font-mono text-rose-900 font-bold flex justify-between">
          <span>Could not load squads: {error}</span>
          <button onClick={loadData} className="underline">
            Retry
          </button>
        </div>
      )}

      {!loading && !error && squads.length === 0 && (
        <div className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-8 text-center text-xs font-mono text-zinc-500">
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
              className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[3px_3px_0px_#2b2622] p-5 flex flex-col justify-between hover:shadow-[5px_5px_0px_#2b2622] hover:-translate-y-0.5 transition-all"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-mono font-bold uppercase bg-[#EFF2FE] border border-ink rounded-[4px] px-2 py-0.5 text-[#3730A3] truncate">
                    {squad.eventName}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-[11px] font-mono font-bold text-amber-800 bg-amber-100 border border-ink px-1.5 py-0.5 rounded-[4px]">
                      {squad.slotsOpen} Slot{squad.slotsOpen > 1 ? 's' : ''} Open
                    </span>
                    {canDelete && (
                      <button
                        type="button"
                        title="Delete squad request"
                        onClick={() => setDeleteTarget(squad)}
                        className="p-1 border border-zinc-300 rounded-[4px] hover:border-rose-500 hover:bg-rose-50 text-rose-600"
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-base mt-2 mb-1 text-ink dark:text-zinc-100">
                  {squad.title}
                </h3>
                <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400">
                  Posted by <strong className="text-ink dark:text-zinc-200">{squad.author}</strong>
                  {squad.branch ? ` (${squad.branch})` : ''} •{' '}
                  <span className="uppercase">{squad.category}</span>
                </p>

                {squad.skillsNeeded.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-4">
                    {squad.skillsNeeded.map((skill, i) => (
                      <span
                        key={i}
                        className="text-[11px] font-mono border border-ink rounded-[4px] px-2 py-0.5 bg-canvas dark:bg-zinc-800 text-ink dark:text-zinc-200"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5 pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold bg-zinc-100 dark:bg-zinc-800 px-2 py-1 border border-zinc-300 dark:border-zinc-700 rounded truncate">
                  Contact: {squad.contact}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyContact(squad)}
                  className="bg-ink text-white font-mono text-xs font-bold px-3 py-1.5 rounded-[6px] border-[1.5px] border-ink shadow-[2px_2px_0px_#2b2622] hover:bg-zinc-800 flex items-center gap-1.5 shrink-0"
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

      {/* Post Request Modal */}
      {showPostModal && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowPostModal(false)}
        >
          <div
            className="bg-white dark:bg-zinc-900 border-[1.5px] border-ink rounded-[6px] shadow-[6px_6px_0px_#2b2622] p-6 max-w-lg w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2">
                <Sparkles size={18} className="text-[#c2553a]" />
                <h2 className="text-lg font-bold">Post Squad / Teammate Callout</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowPostModal(false)}
                className="p-1 border border-ink rounded-[4px]"
              >
                <X size={14} />
              </button>
            </div>
            <p className="text-xs text-zinc-500 font-mono mb-4">
              Find partners with complementary skills for upcoming events.
            </p>

            <form onSubmit={handleCreatePost} className="space-y-4 text-xs font-mono">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Target Event *</label>
                  <select
                    value={newEvent}
                    onChange={(e) => setNewEvent(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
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
                  <label className="block font-bold mb-1">Category *</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as SquadCategory)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
                  >
                    <option value="hackathon">Hackathon</option>
                    <option value="design">Design</option>
                    <option value="robotics">Robotics / Hardware</option>
                    <option value="paper">Paper Presentation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">
                  Pitch / What are you looking for? *
                </label>
                <input
                  type="text"
                  required
                  minLength={5}
                  placeholder="e.g., Need UI designer with Figma experience"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Skills Needed (comma-separated)</label>
                <input
                  type="text"
                  placeholder="React, Python, Figma, Circuit Design"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold mb-1">Slots Open *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={10}
                    value={newSlots}
                    onChange={(e) => setNewSlots(Number(e.target.value))}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold mb-1">Discord / Telegram / Phone *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="@yourhandle or +91 98765 43210"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    className="w-full border-[1.5px] border-ink rounded-[4px] p-2 bg-white dark:bg-zinc-800"
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="flex-1 bg-white dark:bg-zinc-800 border-[1.5px] border-ink font-bold py-2 rounded-[6px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 bg-[#c2553a] hover:bg-[#a83f26] text-white border-[1.5px] border-ink shadow-[2px_2px_0px_#2b2622] font-bold py-2 rounded-[6px] disabled:opacity-60"
                >
                  {submitting ? 'Publishing…' : 'Publish Callout'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
