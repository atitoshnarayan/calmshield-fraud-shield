/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          'Inter',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
      },
      colors: {
        surface: '#F8FAFC',
        mist: '#E2E8F0',
        navy: '#0F172A',
        teal: {
          DEFAULT: '#0D9488',
          dark: '#0F766E',
          light: '#CCFBF1',
        },
        amberbrand: {
          DEFAULT: '#D97706',
          light: '#FEF3C7',
        },
        crimson: {
          DEFAULT: '#DC2626',
          tint: '#FEF2F2',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.06)',
        raised: '0 2px 4px rgba(15, 23, 42, 0.06), 0 16px 40px rgba(15, 23, 42, 0.10)',
      },
    },
  },
  plugins: [],
};
