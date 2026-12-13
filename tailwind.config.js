/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          800: '#192F64',
          900: '#132652',
          950: '#0D1B3E',
        },
        ice: {
          50: '#F4F7FC',
          100: '#EAF1FB',
          200: '#D8E5F8',
        },
      },
    },
  },
  plugins: [],
};
