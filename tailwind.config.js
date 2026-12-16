const colors = require('tailwindcss/colors');
// Palette from the ICMA Pakistan CBE Exam Simulator logo:
// Midnight #100D1C · Royal Purple #542A83 · Champagne Gold #D6AD60 · Platinum Ivory #EAE5DA
module.exports = {
  content: ['./app/**/*.js', './components/**/*.js'],
  theme: { extend: {
    colors: {
      brand: { DEFAULT: '#542A83', 50: '#F4EFFA', 100: '#E6DBF3', 600: '#6B3AA3', 700: '#431F69' },
      navy: { DEFAULT: '#100D1C', 800: '#1A1530', 700: '#2A1F47' },
      accent: { DEFAULT: '#D6AD60', 600: '#C29A47', 50: '#FAF4E6' },
      ivory: '#EAE5DA', canvas: '#F5F2EB', line: '#DDD6C6',
      slate: { ...colors.slate, 500: '#585C70' }, // a touch darker so small captions stay readable on ivory
      ok: '#16A34A', warn: '#F59E0B', bad: '#DC2626' },
    fontFamily: { sans: ['"Segoe UI"', 'system-ui', '-apple-system', 'Roboto', '"Helvetica Neue"', 'Arial', 'sans-serif'],
      display: ['Georgia', 'Cambria', '"Times New Roman"', 'serif'] },
    boxShadow: { card: '0 1px 2px rgb(16 13 28 / 0.05), 0 1px 3px rgb(16 13 28 / 0.05)', lift: '0 6px 18px rgb(16 13 28 / 0.10)' } } },
};
