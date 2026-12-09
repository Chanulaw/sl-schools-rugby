/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        pitch: {
          DEFAULT: '#173A2E',
          dark: '#0E251D',
          light: '#255943',
        },
        gold: {
          DEFAULT: '#C99A2E',
          light: '#E3B94F',
        },
        cream: '#F4F0E4',
        ink: '#1A1A18',
      },
      fontFamily: {
        display: ['"Anton"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
