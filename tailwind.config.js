/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        notte: { 900: '#0B1020', 800: '#111830', 700: '#18213D', 600: '#222C4D' },
        carta: { 50: '#FBF5E9', 100: '#F4EAD5' },
        inchiostro: { 800: '#1E2A5A' },
        oro: { 300: '#FFD36E', 400: '#F5B942' },
        ambra: { 400: '#FFB547' },
        foglia: { 400: '#5BC27A', 600: '#2F8F53' },
        acqua: { 400: '#4FB3E8' },
        grano: { 400: '#E0B25A' },
        movimento: { 400: '#F08A5D' },
        cura: { 400: '#B48CF2' },
        grigio: { 400: '#8A90A0' },
        rosso112: '#D7263D',
      },
      fontFamily: {
        ui: ['"Atkinson Hyperlegible"', 'system-ui', 'sans-serif'],
        serif: ['Fraunces', 'Georgia', 'serif'],
        mano: ['Caveat', 'cursive'],
      },
    },
  },
  plugins: [],
};
