import { Award, FileText, CheckCircle2, Clock } from 'lucide-react';
import { MOCK_ACTIVITIES } from '../data/mockData';

export default function PortfolioPage() {
  const totalPoints = MOCK_ACTIVITIES.filter((a) => a.status === 'verified').reduce(
    (sum, a) => sum + a.points,
    0
  );

  return (
    <div>
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Activity Points & Portfolio</h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            Autonomous college & VTU AICTE activity points verification ledger.
          </p>
        </div>

        <button className="bg-ink text-white border-brutal border-ink rounded-brutal shadow-brutal px-4 py-2 font-mono text-xs font-bold flex items-center gap-2 hover:bg-zinc-800 active:translate-x-0.5 active:translate-y-0.5">
          <FileText size={14} /> Export Audit Dossier (PDF)
        </button>
      </div>

      {/* Progress Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {/* Total Points */}
        <div className="bg-[#FFFDF5] border-brutal border-ink rounded-brutal-lg shadow-brutal p-5">
          <span className="text-[10px] font-mono font-bold tracking-wider text-amber-800 uppercase flex items-center gap-1">
            <Award size={14} /> Degree Milestone
          </span>
          <div className="text-3xl font-black mt-2">
            {totalPoints} <span className="text-sm font-bold text-zinc-500">/ 100 PTS</span>
          </div>
          <div className="w-full bg-zinc-200 h-2.5 rounded-full border border-ink mt-3 overflow-hidden">
            <div className="bg-[#FF5C35] h-full" style={{ width: `${totalPoints}%` }}></div>
          </div>
          <span className="block text-[11px] font-mono text-zinc-500 mt-2 font-semibold">
            {100 - totalPoints} points needed before 8th semester
          </span>
        </div>

        {/* Categories Breakdown */}
        <div className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal p-5 col-span-2 flex flex-col justify-between">
          <span className="text-xs font-mono font-bold">Category Distribution</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-2 text-center">
            <div className="p-2 border border-zinc-200 rounded-brutal-sm bg-canvas">
              <span className="block text-base font-black">20 pts</span>
              <span className="block text-[10px] font-mono text-zinc-500">Hackathons</span>
            </div>
            <div className="p-2 border border-zinc-200 rounded-brutal-sm bg-canvas">
              <span className="block text-base font-black">12 pts</span>
              <span className="block text-[10px] font-mono text-zinc-500">Sports</span>
            </div>
            <div className="p-2 border border-zinc-200 rounded-brutal-sm bg-canvas">
              <span className="block text-base font-black">10 pts</span>
              <span className="block text-[10px] font-mono text-zinc-500">Social Drives</span>
            </div>
            <div className="p-2 border border-zinc-200 rounded-brutal-sm bg-canvas">
              <span className="block text-base font-black">8 pts</span>
              <span className="block text-[10px] font-mono text-zinc-500">Pending Review</span>
            </div>
          </div>
          <span className="text-[11px] font-mono text-emerald-700 font-bold">
            ✓ Balanced across technical and non-technical domains
          </span>
        </div>
      </div>

      {/* Verified Ledger Table */}
      <div className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal overflow-hidden">
        <div className="px-6 py-4 border-b-brutal border-ink bg-canvas flex justify-between items-center">
          <span className="font-mono text-xs font-bold">Activity Participation Ledger</span>
          <span className="text-[11px] font-mono text-zinc-500">{MOCK_ACTIVITIES.length} Records</span>
        </div>

        <div className="divide-y divide-zinc-200">
          {MOCK_ACTIVITIES.map((act) => (
            <div key={act.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50">
              <div>
                <h4 className="font-bold text-sm">{act.title}</h4>
                <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono mt-0.5">
                  <span>{act.category}</span>
                  <span>•</span>
                  <span>{act.date}</span>
                  <span>•</span>
                  <span className="font-semibold text-ink">Role: {act.role}</span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-xs px-2.5 py-1 border border-ink rounded-brutal-sm bg-category-sportsBg text-emerald-950">
                  +{act.points} Pts
                </span>
                {act.status === 'verified' ? (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-700 font-bold">
                    <CheckCircle2 size={14} /> Verified
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-[11px] font-mono text-amber-700 font-bold">
                    <Clock size={14} /> Pending
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}