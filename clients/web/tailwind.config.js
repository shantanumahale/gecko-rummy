/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        gecko: {
          green: '#22C55E',
        },
        scales: {
          gold: '#FBBF24',
        },
        surface: {
          bg: '#0F172A',
          card: '#1E293B',
          border: '#334155',
          hover: '#253348',
        },
        brand: {
          primary: '#22C55E',
          secondary: '#7C3AED',
        },
        outcome: {
          yes: '#22C55E',
          no: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};
