import { MOCK_CLUBS } from '../data/mockData';

export default function ClubsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-6">BMSCE Clubs & Societies</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {MOCK_CLUBS.map((club) => (
          <div key={club.id} className="bg-white border-brutal border-ink rounded-brutal-lg shadow-brutal p-5">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 border-brutal border-ink rounded-brutal-sm bg-category-fsaeBg font-mono font-black flex items-center justify-center">
                {club.code}
              </div>
              <div>
                <h3 className="font-bold text-base leading-tight">{club.name}</h3>
                <span className="text-xs text-zinc-500 font-mono">{club.department}</span>
              </div>
            </div>
            <p className="text-xs text-zinc-600 mb-4">{club.summary}</p>
            <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 border border-ink rounded-sm bg-category-sportsBg">
              {club.recruitmentStatus}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}