/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: '#0D1117',
        panel: '#151B26',
        'panel-2': '#1C2431',
        accent: '#F2A93B',
        'accent-2': '#4FD1C5',
        danger: '#F26B6B',
        text: '#E7EAF0',
        'text-muted': '#8891A5',
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
        display: ['"IBM Plex Mono"', '"Fira Code"', 'monospace'],
        mono: ['"IBM Plex Mono"', '"Fira Code"', 'monospace'],
      },
    },
  },
  plugins: [],
}
