import { useState } from 'react';
import { Users, Plus, MessageSquare, Sparkles, Filter } from 'lucide-react';

interface SquadListing {
  id: string;
  eventName: string;
  category: 'hackathon' | 'design' | 'robotics' | 'paper';
  title: string;
  author: string;
  branch: string;
  skillsNeeded: string[];
  slotsOpen: number;
  contact: string;
}

const INITIAL_SQUADS: SquadListing[] = [
  {
    id: 'sq-1',
    eventName: 'HackBMSCE: 24h Build Sprint',
    category: 'hackathon',
    title: 'Looking for FastAPI / Postgres dev for FinTech prototype',
    author: 'Rahul S.',
    branch: 'CSE 5th Sem',
    skillsNeeded: ['FastAPI', 'PostgreSQL', 'Tailwind'],
    slotsOpen: 1,
    contact: '@rahul_cs',
  },
  {
    id: 'sq-2',
    eventName: 'HackBMSCE: 24h Build Sprint',
    category: 'hackathon',
    title: 'Need a Figma / UI designer with brutalist or modern sensibilities',
    author: 'Ananya M.',
    branch: 'ISE 5th Sem',
    skillsNeeded: ['Figma', 'Prototyping', 'User Research'],
    slotsOpen: 2,
    contact: '@ananya_ise',
  },
  {
    id: 'sq-3',
    eventName: 'Chassis & Powertrain Induction',
    category: 'robotics',
    title: 'Teammates interested in FS Electric telemetry & sensor telemetry',
    author: 'Kiran V.',
    branch: 'ECE 3rd Sem',
    skillsNeeded: ['Embedded C', 'CAN Bus', 'Arduino'],
    slotsOpen: 1,
    contact: '@kiran_ece',
  },
];

export default function FindTeammatePage() {
  const [squads, setSquads] = useState<SquadListing[]>(INITIAL_SQUADS);
  const [filter, setFilter] = useState<string>('all');
  const [showPostModal, setShowPostModal] = useState(false);

  // New post form state
  const [newTitle, setNewTitle] = useState('');
  const [newEvent, setNewEvent] = useState('HackBMSCE: 24h Build Sprint');
  const [newSkills, setNewSkills] = useState('');
  const [newContact, setNewContact] = useState('');

  const handleCreatePost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newSquad: SquadListing = {
      id: `sq-${Date.now()}`,
      eventName: newEvent,
      category: 'hackathon',
      title: newTitle,
      author: 'Rahul S.',
      branch: 'CSE 5th Sem',
      skillsNeeded: newSkills.split(',').map((s) => s.trim()).filter(Boolean),
      slotsOpen: 1,
      contact: newContact || '@rahul_cs',
    };

    setSquads([newSquad, ...squads]);
    setShowPostModal(false);
    setNewTitle('');
    setNewSkills('');
  };

  const filteredSquads = squads.filter((s) => {
    if (filter === 'all') return true;
    return s.category === filter;
  });

  return (
    <div>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Find Teammates & Squads</h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Connect with BMSCE peers for hackathons, paper presentations, and tech teams.
          </p>
        </div>

        <button
          onClick={() => setShowPostModal(true)}
          className="bg-action-primary text-white font-mono text-xs font-bold px-4 py-2.5 rounded-brutal border-brutal border-ink shadow-brutal flex items-center gap-1.5 hover:bg-action-primaryHover active:translate-x-0.5 active:translate-y-0.5"
        >
          <Plus size={14} /> Post Squad Request
        </button>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-6">
        <span className="text-xs font-mono font-bold text-zinc-500 flex items-center gap-1 mr-2">
          <Filter size={12} /> Filter:
        </span>
        {['all', 'hackathon', 'design', 'robotics'].map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-full border-brutal border-ink capitalize transition-all ${
              filter === cat ? 'bg-ink text-white shadow-brutal-sm' : 'bg-white text-ink hover:bg-zinc-100'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Squad Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredSquads.map((squad) => (
          <div
            key={squad.id}
            className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal p-5 flex flex-col justify-between hover:shadow-brutal-lg hover:-translate-y-0.5 transition-all"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-bold uppercase bg-category-techBg border border-ink rounded-brutal-sm px-2 py-0.5 text-category-tech">
                  {squad.eventName}
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-700 bg-action-warningBg border border-ink px-1.5 py-0.5 rounded-brutal-sm">
                  {squad.slotsOpen} Slot{squad.slotsOpen > 1 ? 's' : ''} Open
                </span>
              </div>

              <h3 className="font-bold text-base mt-2 mb-1">{squad.title}</h3>
              <p className="text-xs font-mono text-zinc-500">
                Posted by <strong className="text-ink">{squad.author}</strong> ({squad.branch})
              </p>

              {/* Skills required pills */}
              <div className="flex flex-wrap gap-1.5 mt-4">
                {squad.skillsNeeded.map((skill, i) => (
                  <span
                    key={i}
                    className="text-[11px] font-mono border-brutal border-ink rounded-brutal-sm px-2 py-0.5 bg-canvas"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-zinc-200 flex items-center justify-between">
              <span className="text-xs font-mono font-bold bg-zinc-100 px-2 py-1 border border-zinc-300 rounded">
                Contact: {squad.contact}
              </span>
              <button
                onClick={() => alert(`Connect with ${squad.author} at ${squad.contact}`)}
                className="bg-ink text-white font-mono text-xs font-bold px-3 py-1.5 rounded-brutal border-brutal border-ink shadow-brutal-sm hover:bg-zinc-800 flex items-center gap-1"
              >
                <MessageSquare size={12} /> Ask to Join
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Post Request Modal */}
      {showPostModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal-lg p-6 max-w-lg w-full">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles size={18} className="text-action-primary" />
              <h2 className="text-lg font-bold">Post Squad / Teammate Callout</h2>
            </div>
            <p className="text-xs text-zinc-500 font-mono mb-4">
              Find partners with complementary skills for upcoming events.
            </p>

            <form onSubmit={handleCreatePost} className="space-y-4">
              <div>
                <label className="block text-xs font-mono font-bold mb-1">Target Event</label>
                <select
                  value={newEvent}
                  onChange={(e) => setNewEvent(e.target.value)}
                  className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2 bg-white"
                >
                  <option>HackBMSCE: 24h Build Sprint</option>
                  <option>Chassis & Powertrain Induction</option>
                  <option>Utsav 2026: Music Auditions</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono font-bold mb-1">Pitch / What are you looking for?</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Need UI designer with Figma experience"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold mb-1">Skills Needed (comma-separated)</label>
                <input
                  type="text"
                  placeholder="React, Python, Figma, Circuit Design"
                  value={newSkills}
                  onChange={(e) => setNewSkills(e.target.value)}
                  className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2 bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-bold mb-1">Your Discord / Telegram / Phone</label>
                <input
                  type="text"
                  placeholder="@yourhandle or +91 98765 43210"
                  value={newContact}
                  onChange={(e) => setNewContact(e.target.value)}
                  className="w-full text-xs font-mono border-brutal border-ink rounded-brutal-sm p-2 bg-white"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPostModal(false)}
                  className="flex-1 bg-white border-brutal border-ink font-mono text-xs font-bold py-2 rounded-brutal hover:bg-canvas"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-action-primary text-white border-brutal border-ink shadow-brutal font-mono text-xs font-bold py-2 rounded-brutal hover:bg-action-primaryHover"
                >
                  Publish Callout
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}