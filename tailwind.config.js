/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        durva: '#00e5ff',
        treme: '#ff00ff',
        background: '#0a0a0c',
        card: '#16161a',
      },
    },
  },
  plugins: [],
}
