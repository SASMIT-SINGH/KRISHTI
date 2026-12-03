/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
      },
      keyframes: {
        scanline: {
          '0%': { transform: 'translateY(-10%)' },
          '50%': { transform: 'translateY(105%)' },
          '100%': { transform: 'translateY(-10%)' },
        },
      },
      animation: {
        scanline: 'scanline 1.15s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
