/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        canvas: "#F7F6F2",
        ink: "#121212",
        category: {
          tech: "#4F46E5",
          techBg: "#EEF2FF",
          cultural: "#FF5C35",
          culturalBg: "#FFEFEA",
          fsae: "#D97706",
          fsaeBg: "#FEF3C7",
          sports: "#059669",
          sportsBg: "#ECFDF5",
        },
        action: {
          primary: "#FF5C35",
          primaryHover: "#E64A24",
          warning: "#F59E0B",
          warningBg: "#FEF3C7",
          warningBorder: "#FBBF24",
          liveBg: "#EDE9FE",
          liveAccent: "#7C3AED",
        },
      },
      borderRadius: {
        'brutal': '4px',
        'brutal-lg': '6px',
        'brutal-sm': '2px',
      },
      borderWidth: {
        'brutal': '1.5px',
      },
      boxShadow: {
        'brutal-sm': '2px 2px 0px 0px #121212',
        'brutal': '3px 3px 0px 0px #121212',
        'brutal-lg': '4px 4px 0px 0px #121212',
        'brutal-xl': '6px 6px 0px 0px #121212',
      },
    },
  },
  plugins: [],
};