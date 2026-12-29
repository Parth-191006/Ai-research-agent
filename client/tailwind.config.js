/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'var(--bg)',
        card: 'var(--surface)',
        raised: 'var(--surface)',
        ink: 'var(--text)',
        'ink-soft': '#2B3140',
        muted: 'var(--text-secondary)',
        faint: '#6A6D74',
        line: 'var(--border)',
        'line-strong': '#C9BDA7',
        highlight: 'var(--highlight)',
        // Deep cobalt: buttons, links and focus states.
        brand: {
          50: '#EEF1FC',
          100: '#DCE3FA',
          300: '#A3B4EF',
          400: '#6A83E2',
          500: '#3B5AD8',
          600: '#2443C9',
          700: '#1B34A0',
        },
        // Muted status colours, used for small dots and badges.
        emerald: {
          400: '#2E7D5A',
          500: '#256B4B',
          600: '#1E5A3E',
        },
        sky: {
          400: '#3D6488',
          500: '#335573',
        },
        violet: {
          500: '#4F4382',
        },
        fuchsia: {
          500: '#6A4160',
        },
        amber: {
          400: '#946200',
          500: '#815400',
          600: '#6B4500',
        },
        rose: {
          500: '#B42318',
          600: '#942017',
        },
      },
      fontFamily: {
        sans: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Fraunces"', '"Source Serif 4"', 'Georgia', 'serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(21, 25, 35, 0.05), 0 10px 24px -18px rgba(21, 25, 35, 0.22)',
        lift: '0 2px 4px rgba(21, 25, 35, 0.05), 0 22px 44px -22px rgba(21, 25, 35, 0.32)',
      },
      keyframes: {
        'pulse-dot': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
      },
      animation: {
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
