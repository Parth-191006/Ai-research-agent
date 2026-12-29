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
        'ink-soft': '#2B3037',
        muted: 'var(--text-secondary)',
        faint: '#646C77',
        line: 'var(--border)',
        'line-strong': '#C3CAD3',
        highlight: 'var(--highlight)',
        // Accent blue: buttons, links and focus states only.
        brand: {
          50: '#EEF2FD',
          100: '#DFE7FC',
          300: '#A9BCF4',
          400: '#6E8EEB',
          500: '#2F5CE0',
          600: '#1F4BD8',
          700: '#193CAE',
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
        display: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Georgia', 'Cambria', 'serif'],
        mono: ['"Source Sans 3"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(23, 25, 28, 0.04)',
        lift: '0 6px 20px rgba(23, 25, 28, 0.08)',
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
