/** @type {import('tailwindcss').Config} */
export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F7F6F2",
        ink: "#2b2622",
        cream: "#fff8ee",
        terracotta: {
          DEFAULT: "#c2553a",
          hover: "#a83f26",
          light: "#FFF3EE",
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
      },
    },
  },
  plugins: [],
};