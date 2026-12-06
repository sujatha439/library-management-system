/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50: '#eef2f9',
          100: '#d6e0f0',
          200: '#b0c3e2',
          300: '#829fd0',
          400: '#567abc',
          500: '#3559a0',
          600: '#264482',
          700: '#1e3567',
          800: '#16274d',
          900: '#0f1b36',
          950: '#091124',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 27, 54, 0.06), 0 1px 2px rgba(15, 27, 54, 0.04)',
        'card-hover': '0 10px 25px -5px rgba(15, 27, 54, 0.08), 0 4px 10px -2px rgba(15, 27, 54, 0.04)',
      },
    },
  },
  plugins: [],
};
