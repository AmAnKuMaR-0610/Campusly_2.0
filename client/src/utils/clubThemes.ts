import type { CSSProperties } from 'react';

export interface ClubVisualTheme {
  label: string;
  gradientClass: string;
  accentHex: string;
  patternStyle: CSSProperties;
}

const svgDataUri = (svg: string) =>
  `url("data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}")`;

const THEMES: Record<string, ClubVisualTheme> = {
  aero: {
    label: 'Aerospace Radar',
    gradientClass: 'from-slate-950 via-sky-950 to-cyan-950',
    accentHex: '#0284C7',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><g fill="none" stroke="rgba(125,211,252,0.14)" stroke-width="1"><circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="24"/><path d="M60 4v112M4 60h112"/><path d="M60 22l10 24-10-5-10 5z" fill="rgba(56,189,248,0.18)"/></g></svg>`
      ),
      backgroundSize: '120px 120px',
    },
  },
  bullz: {
    label: 'Motorsport Telemetry',
    gradientClass: 'from-stone-950 via-amber-950 to-zinc-900',
    accentHex: '#D97706',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><g fill="rgba(251,191,36,0.11)"><rect x="0" y="0" width="16" height="16"/><rect x="32" y="0" width="16" height="16"/><rect x="16" y="16" width="16" height="16"/><rect x="48" y="16" width="16" height="16"/></g><path d="M0 52 L24 44 L44 54 L64 38" fill="none" stroke="rgba(245,158,11,0.2)" stroke-width="2"/></svg>`
      ),
      backgroundSize: '64px 64px',
    },
  },
  ninaad: {
    label: 'Acoustic Staff',
    gradientClass: 'from-rose-950 via-red-950 to-amber-950',
    accentHex: '#E11D48',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="80" viewBox="0 0 100 80"><g stroke="rgba(253,164,175,0.14)" stroke-width="1" fill="none"><path d="M0 16h100M0 24h100M0 32h100M0 40h100M0 48h100"/><circle cx="28" cy="40" r="5" fill="rgba(251,113,133,0.18)"/><path d="M33 40V14l22-5v26"/><circle cx="50" cy="35" r="5" fill="rgba(251,113,133,0.18)"/></g></svg>`
      ),
      backgroundSize: '100px 80px',
    },
  },
  protocol: {
    label: 'Systems Terminal',
    gradientClass: 'from-slate-950 via-indigo-950 to-zinc-900',
    accentHex: '#4F46E5',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><path d="M0 20h80M0 60h80M20 0v80M60 0v80" stroke="rgba(129,140,248,0.13)" stroke-width="1"/><path d="M12 14l8 6-8 6M24 26h10" stroke="rgba(165,180,252,0.22)" stroke-width="2" fill="none"/></svg>`
      ),
      backgroundSize: '80px 80px',
    },
  },
  ieee: {
    label: 'Circuit Matrix',
    gradientClass: 'from-blue-950 via-indigo-900 to-slate-900',
    accentHex: '#4338CA',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90"><g fill="none" stroke="rgba(96,165,250,0.16)" stroke-width="1.5"><path d="M10 20h25l10 10h35M15 65h30l12-12h23"/><circle cx="10" cy="20" r="3" fill="rgba(96,165,250,0.22)"/><circle cx="57" cy="53" r="3" fill="rgba(96,165,250,0.22)"/></g></svg>`
      ),
      backgroundSize: '90px 90px',
    },
  },
  fac: {
    label: 'Atelier Canvas',
    gradientClass: 'from-orange-950 via-rose-950 to-stone-900',
    accentHex: '#FF5C35',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><circle cx="24" cy="24" r="14" fill="rgba(251,146,60,0.13)"/><rect x="56" y="18" width="24" height="24" rx="4" fill="rgba(244,63,94,0.12)" transform="rotate(14 68 30)"/><path d="M12 76 Q38 56 64 78 T92 70" stroke="rgba(253,186,116,0.18)" stroke-width="2.5" fill="none"/></svg>`
      ),
      backgroundSize: '100px 100px',
    },
  },
  falcons: {
    label: 'Cinema Aperture',
    gradientClass: 'from-zinc-950 via-emerald-950 to-neutral-900',
    accentHex: '#15803D',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><g fill="none" stroke="rgba(74,222,128,0.15)" stroke-width="1.2"><rect x="14" y="22" width="68" height="52" rx="4"/><circle cx="48" cy="48" r="16"/><polygon points="48,34 59,48 48,62 37,48"/></g></svg>`
      ),
      backgroundSize: '96px 96px',
    },
  },
  pravruthi: {
    label: 'Stage Spotlight',
    gradientClass: 'from-neutral-950 via-amber-950 to-red-950',
    accentHex: '#B45309',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><polygon points="60,0 110,120 10,120" fill="rgba(251,191,36,0.08)"/><circle cx="60" cy="76" r="22" stroke="rgba(251,191,36,0.15)" fill="none" stroke-width="1.5"/></svg>`
      ),
      backgroundSize: '120px 120px',
    },
  },
  rotaract: {
    label: 'Community Gear',
    gradientClass: 'from-purple-950 via-fuchsia-950 to-slate-900',
    accentHex: '#7C3AED',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><g fill="none" stroke="rgba(216,180,254,0.15)" stroke-width="1.5"><circle cx="48" cy="48" r="24"/><circle cx="48" cy="48" r="10"/><path d="M48 16v8M48 72v8M16 48h8M72 48h8"/></g></svg>`
      ),
      backgroundSize: '96px 96px',
    },
  },
  pentagram: {
    label: 'Geometric Axiom',
    gradientClass: 'from-slate-950 via-blue-950 to-indigo-950',
    accentHex: '#2563EB',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><polygon points="48,12 84,38 70,80 26,80 12,38" fill="none" stroke="rgba(147,197,253,0.15)" stroke-width="1.4"/></svg>`
      ),
      backgroundSize: '96px 96px',
    },
  },
  codex: {
    label: 'Cipher Mesh',
    gradientClass: 'from-zinc-950 via-violet-950 to-indigo-950',
    accentHex: '#6366F1',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80"><text x="10" y="28" fill="rgba(167,139,250,0.16)" font-family="monospace" font-size="14">0x7F</text><text x="38" y="64" fill="rgba(167,139,250,0.14)" font-family="monospace" font-size="14">{zk}</text></svg>`
      ),
      backgroundSize: '80px 80px',
    },
  },
  sports: {
    label: 'Stadium Track',
    gradientClass: 'from-emerald-950 via-teal-950 to-zinc-900',
    accentHex: '#059669',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="60" viewBox="0 0 100 60"><g fill="none" stroke="rgba(110,231,183,0.14)" stroke-width="1.5"><path d="M0 15h100M0 30h100M0 45h100"/><circle cx="50" cy="30" r="14"/></g></svg>`
      ),
      backgroundSize: '100px 60px',
    },
  },
  nss: {
    label: 'Earth & Canopy',
    gradientClass: 'from-green-950 via-emerald-950 to-teal-950',
    accentHex: '#16A34A',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90"><path d="M20 70 C20 35, 65 20, 70 20 C70 55, 45 70, 20 70 Z" fill="rgba(134,239,172,0.10)" stroke="rgba(134,239,172,0.16)" stroke-width="1.2"/></svg>`
      ),
      backgroundSize: '90px 90px',
    },
  },
  edc: {
    label: 'Venture Grid',
    gradientClass: 'from-amber-950 via-yellow-950 to-stone-900',
    accentHex: '#CA8A04',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="90" height="90" viewBox="0 0 90 90"><path d="M10 70 L32 48 L50 58 L78 22" fill="none" stroke="rgba(253,224,71,0.18)" stroke-width="2"/><polygon points="78,22 68,24 76,32" fill="rgba(253,224,71,0.2)"/></svg>`
      ),
      backgroundSize: '90px 90px',
    },
  },
  gdsc: {
    label: 'Cloud Nodes',
    gradientClass: 'from-blue-950 via-sky-950 to-indigo-950',
    accentHex: '#2563EB',
    patternStyle: {
      backgroundImage: svgDataUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><g fill="rgba(147,197,253,0.15)" stroke="rgba(147,197,253,0.16)" stroke-width="1"><circle cx="24" cy="30" r="6"/><circle cx="70" cy="26" r="5"/><circle cx="52" cy="68" r="7"/><path d="M24 30 L70 26 L52 68 Z" fill="none"/></g></svg>`
      ),
      backgroundSize: '96px 96px',
    },
  },
  default: {
    label: 'BMSCE Campus',
    gradientClass: 'from-slate-900 via-indigo-950 to-slate-900',
    accentHex: '#4F46E5',
    patternStyle: {
      backgroundImage: 'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
      backgroundSize: '18px 18px',
    },
  },
};

export function getClubTheme(themeKey?: string | null): ClubVisualTheme {
  if (!themeKey) return THEMES.default;
  return THEMES[themeKey.toLowerCase()] ?? THEMES.default;
}

export const THEME_PRESETS = Object.entries(THEMES).map(([key, theme]) => ({
  key, label: theme.label, accent: theme.accentHex, bg: theme.gradientClass,
}));
