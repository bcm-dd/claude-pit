/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: '#ff6b35',
          hover: '#ff7a47',
          light: 'rgba(255, 107, 53, 0.2)'
        },
        dark: {
          DEFAULT: '#0a0a0b',
          card: '#111113',
          border: 'rgba(255, 255, 255, 0.1)'
        }
      }
    },
  },
  plugins: [],
};
