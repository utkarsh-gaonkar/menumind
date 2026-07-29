/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Neutral surface scale (used for both light "warm paper" and dark "ink" modes)
        surface: {
          50: '#faf8f4',
          100: '#f2efe7',
          200: '#e8e3d8',
          800: '#14171d',
          900: '#0b0e14',
          950: '#07090d',
        },
        ink: {
          DEFAULT: '#1c1b19',
          soft: '#5b5750',
        },
        // Signature gradient accent — evolved from the original brand teal
        brand: {
          from: '#0ea5a0',
          via: '#14b8a6',
          to: '#34d399',
          DEFAULT: '#0d9488',
        },
        safe: { DEFAULT: '#10b981', bg: '#0f2e24', bgLight: '#e7f6ef' },
        caution: { DEFAULT: '#f59e0b', bg: '#332107', bgLight: '#fdf1dc' },
        avoid: { DEFAULT: '#f43f5e', bg: '#340f18', bgLight: '#fbe3e8' },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', '"SFMono-Regular"', 'monospace'],
      },
      backdropBlur: { xs: '2px' },
      boxShadow: {
        glass: '0 1px 0 0 rgba(255,255,255,0.06) inset, 0 20px 40px -20px rgba(0,0,0,0.55)',
        'glass-light': '0 1px 0 0 rgba(255,255,255,0.6) inset, 0 20px 40px -22px rgba(28,27,25,0.25)',
        glow: '0 0 0 1px rgba(20,184,166,0.4), 0 0 24px -4px rgba(20,184,166,0.55)',
      },
      keyframes: {
        'scan-sweep': {
          '0%, 100%': { top: '6%' },
          '50%': { top: '90%' },
        },
        'radar-spin': {
          to: { transform: 'rotate(360deg)' },
        },
        'pulse-ring': {
          '0%': { boxShadow: '0 0 0 0 rgba(244,63,94,0.55)' },
          '70%': { boxShadow: '0 0 0 16px rgba(244,63,94,0)' },
          '100%': { boxShadow: '0 0 0 0 rgba(244,63,94,0)' },
        },
        'wave-bar': {
          '0%, 100%': { transform: 'scaleY(0.3)' },
          '50%': { transform: 'scaleY(1)' },
        },
        'fade-up': {
          from: { opacity: 0, transform: 'translateY(6px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        'blob-drift': {
          '0%, 100%': { transform: 'translate(0,0) scale(1)' },
          '33%': { transform: 'translate(4%, -6%) scale(1.08)' },
          '66%': { transform: 'translate(-4%, 4%) scale(0.96)' },
        },
      },
      animation: {
        'scan-sweep': 'scan-sweep 1.8s ease-in-out infinite',
        'radar-spin': 'radar-spin 3.2s linear infinite',
        'pulse-ring': 'pulse-ring 1.4s ease-in-out infinite',
        'fade-up': 'fade-up 0.35s ease-out both',
        'blob-drift': 'blob-drift 14s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
