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
        'ink-soft': '#2C332D',
        muted: 'var(--text-secondary)',
        faint: '#6E776F',
        line: 'var(--border)',
        'line-strong': 'var(--border-strong)',
        highlight: 'var(--highlight)',
        // Burnt orange: links, active states and small accents.
        brand: {
          50: '#FDF1EA',
          100: '#FBE1D3',
          200: '#F8C7AE',
          300: '#F3A182',
          400: '#EC7550',
          500: '#E8552A',
          600: '#C4431B',
          700: '#A13613',
        },
        // Deep status colours for small dots, badges and icons.
        emerald: {
          400: '#2F855A',
          500: '#23734C',
          600: '#1B5E3E',
        },
        sky: {
          400: '#3A6EA5',
          500: '#2F5C8A',
        },
        violet: {
          500: '#5B4B8A',
        },
        fuchsia: {
          500: '#8A3F6B',
        },
        amber: {
          400: '#9A6508',
          500: '#855607',
          600: '#6E4705',
        },
        rose: {
          500: '#BE2F22',
          600: '#9B241A',
        },
      },
      fontFamily: {
        sans: ['"Schibsted Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['"Bricolage Grotesque"', '"Schibsted Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Newsreader"', 'Georgia', 'Cambria', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(18, 21, 17, 0.04), 0 14px 30px -22px rgba(18, 21, 17, 0.28)',
        lift: '0 2px 4px rgba(18, 21, 17, 0.05), 0 28px 50px -24px rgba(18, 21, 17, 0.38)',
      },
      keyframes: {
        'pulse-dot': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
        'float-in': {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
        'float-in': 'float-in 0.28s ease-out both',
      },
    },
  },
  plugins: [],
};
