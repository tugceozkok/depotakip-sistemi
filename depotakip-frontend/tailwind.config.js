/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'brand-dark': '#1a293b', // Tasarımdaki o lacivert menü rengi
        'brand-light': '#f4f6f8', // Tasarımdaki açık gri arka plan
      }
    },
  },
  plugins: [],
}