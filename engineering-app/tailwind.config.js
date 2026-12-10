/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0f5fa',
          100: '#dde8f3',
          200: '#bcd2e8',
          300: '#8fb4d8',
          400: '#5f90c0',
          500: '#3d74a8',
          600: '#2d5c8a',
          700: '#244a70',
          800: '#1f3d5c',
          900: '#1b3350',
          950: '#112238',
        },
        accent: {
          50: '#fdf8ee',
          100: '#faefd4',
          200: '#f4dca6',
          300: '#ecc56f',
          400: '#e4ad43',
          500: '#d4922a',
          600: '#b67420',
          700: '#955a1f',
          800: '#7a4a20',
          900: '#663d1f',
        },
        success: {
          50: '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',
          700: '#047857',
        },
        warning: {
          50: '#fff7ed',
          100: '#ffedd5',
          500: '#f97316',
          600: '#ea580c',
          700: '#c2410c',
        },
        error: {
          50: '#fff1f2',
          100: '#ffe4e6',
          500: '#f43f5e',
          600: '#e11d48',
          700: '#be123c',
        },
      },
      fontFamily: {
        sans: ['Vazirmatn', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(12px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'draw-in': {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s ease-out both',
        'draw-in': 'draw-in 1.2s ease-out both',
      },
    },
  },
  plugins: [],
};
