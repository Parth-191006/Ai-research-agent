/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F2EEE3',
        card: '#FBF9F2',
        raised: '#FFFFFF',
        ink: '#14130F',
        'ink-soft': '#3A372E',
        muted: '#6B6455',
        faint: '#736B5C',
        line: '#DAD2C1',
        'line-strong': '#B9AE97',
        // Vermilion printing ink: the single signal colour on cream paper.
        brand: {
          300: '#EB9376',
          400: '#E26943',
          500: '#D8491F',
          600: '#BF3A15',
          700: '#9C2E12',
        },
        // Risograph ink blue: secondary accent, used sparingly.
        electric: '#2743C2',
        // Status palettes tuned to stay readable on warm paper.
        emerald: {
          400: '#2F6249',
          500: '#2A5942',
          600: '#234C38',
        },
        sky: {
          400: '#325774',
          500: '#2B4B64',
        },
        violet: {
          500: '#473764',
        },
        fuchsia: {
          500: '#5A344B',
        },
        amber: {
          400: '#7A4F10',
          500: '#69440E',
          600: '#57380C',
        },
        rose: {
          500: '#782B25',
          600: '#64231E',
        },
      },
      fontFamily: {
        sans: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Fraunces', 'Georgia', 'Cambria', 'serif'],
        serif: ['Literata', 'Georgia', 'Cambria', 'serif'],
        mono: ['"Geist Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '4px 4px 0 0 rgba(20, 19, 15, 0.07)',
        lift: '7px 7px 0 0 rgba(20, 19, 15, 0.16)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'pulse-dot': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.8)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.35s ease both',
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
