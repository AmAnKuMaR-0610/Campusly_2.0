/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["../server/prisma/seed*.ts", "./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['Plus Jakarta Sans', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        canvas: 'var(--bg)',
        surface: 'var(--surface)',
        'surface-secondary': 'var(--surface-secondary)',
        ink: '#29252A',
        primary: 'var(--text-primary)',
        muted: 'var(--text-secondary)',
        borderc: 'var(--border)',
        accent: 'var(--accent)',
        'accent-light': 'var(--accent-light)',
        cream: '#fff8ee',
        terracotta: {
          DEFAULT: "#c2553a",
          hover: "#a83f26",
          light: "#FFF3EE",
        },
        action: {
          primary: "#c2553a",
          primaryHover: "#a83f26",
          warning: "#FBBF24",
          warningBg: "#FEF3C7",
        },
        category: {
          tech: "#3730A3",
          techBg: "#EFF2FE",
          cultural: "#9A2C14",
          culturalBg: "#FFF3EE",
          fsae: "#92400E",
          fsaeBg: "#FEF5E7",
          sports: "#059669",
          sportsBg: "#EDF9F3",
          social: "#6B21A8",
          socialBg: "#F5EDFD",
          recruit: "#1E40AF",
          recruitBg: "#EFF5FE",
        },
      },
      borderRadius: {
        'brutal-lg': '6px',
        'brutal': '6px',
        'brutal-sm': '4px',
      },
      borderWidth: {
        'brutal': '1.5px',
      },
      boxShadow: {
        'brutal-sm': '2px 2px 0px 0px #2b2622',
        'brutal': '3px 3px 0px 0px #2b2622',
        'brutal-lg': '5px 5px 0px 0px #2b2622',
        'brutal-xl': '6px 6px 0px 0px #2b2622',
      },
    },
  },
  plugins: [],
};
