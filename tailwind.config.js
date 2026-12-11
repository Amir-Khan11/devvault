/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vault: {
          dark: '#0A0A0A',
          panel: '#111111',
          panel2: '#161616',
          border: '#1E1E1E',
          border2: '#2A2A2A',
          accent: '#6366F1',
          'accent-dim': '#4F46E5',
          'accent-muted': '#6366F115',
          muted: '#3F3F46',
          subtle: '#27272A',
          note: '#3B82F6',
          snippet: '#10B981',
          journal: '#F59E0B',
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.15s ease-out',
        'slide-up': 'slideUp 0.2s ease-out',
        'scale-in': 'scaleIn 0.15s ease-out',
      },
      keyframes: {
        fadeIn: { from: { opacity: '0' }, to: { opacity: '1' } },
        slideUp: { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn: { from: { opacity: '0', transform: 'scale(0.97)' }, to: { opacity: '1', transform: 'scale(1)' } },
      }
    },
  },
  plugins: [],
}
