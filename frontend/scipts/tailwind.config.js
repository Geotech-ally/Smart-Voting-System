/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Syne"', 'sans-serif'],
        body: ['"DM Sans"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        ink: {
          DEFAULT: '#0A0A0F',
          soft: '#13131A',
          muted: '#1E1E2A',
        },
        volt: {
          DEFAULT: '#C8FF00',
          dim: '#A3D000',
          glow: 'rgba(200,255,0,0.15)',
        },
        slate: {
          ui: '#2A2A3A',
          border: '#333348',
          text: '#8888A8',
          light: '#BBBBCC',
        },
        status: {
          active: '#00FF94',
          ended: '#FF6B6B',
          pending: '#FFB800',
        }
      },
      animation: {
        'pulse-volt': 'pulse-volt 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fade-in 0.4s ease-out',
        'slide-up': 'slide-up 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'ticker': 'ticker 20s linear infinite',
      },
      keyframes: {
        'pulse-volt': {
          '0%, 100%': { opacity: '1', boxShadow: '0 0 0 0 rgba(200,255,0,0.4)' },
          '50%': { opacity: '0.8', boxShadow: '0 0 0 8px rgba(200,255,0,0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'ticker': {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        }
      },
    },
  },
  plugins: [],
}
