/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        obsidian: '#050814',
        navy: '#0a1026',
        emeraldGlow: '#10b981',
        cyanGlow: '#06b6d4',
        violetGlow: '#8b5cf6',
      },
      boxShadow: {
        glass: '0 8px 32px rgba(2, 6, 23, 0.55)',
        neon: '0 0 24px rgba(6, 182, 212, 0.25)',
      },
    },
  },
  plugins: [],
};
