/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: ['class', '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#4f46e5',
          purple: '#7c3aed',
          indigo: '#6366f1',
          lightBlue: 'rgba(79, 70, 229, 0.08)',
          lightPurple: 'rgba(124, 58, 237, 0.08)',
        },
        dark: {
          bg: '#080b14',
          card: '#0e1220',
          tertiary: '#141828',
          border: '#1e2540',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        heading: ['Outfit', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Courier New', 'monospace'],
      },
      boxShadow: {
        glow: '0 0 25px rgba(99, 102, 241, 0.35)',
        'glow-sm': '0 0 12px rgba(99, 102, 241, 0.2)',
        glass: '0 8px 32px 0 rgba(0, 0, 0, 0.37)',
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      }
    },
  },
  plugins: [],
}
