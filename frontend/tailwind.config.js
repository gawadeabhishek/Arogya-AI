/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#F1F8F6',
          100: '#DCEDE9',
          200: '#B8DBD3',
          300: '#89C2B6',
          400: '#55A394',
          500: '#2E8778',
          600: '#0F6B5E',
          700: '#0C584E',
          800: '#0B463F',
          900: '#0A3A35',
        },
        canvas: '#F6F7F8',
        surface: '#FFFFFF',
      },
      fontFamily: {
        sans: ['Inter', 'Noto Sans Devanagari', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'Noto Sans Devanagari', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 1px rgba(15, 23, 42, 0.02)',
        elevated: '0 10px 30px -10px rgba(15, 23, 42, 0.12), 0 2px 8px rgba(15, 23, 42, 0.04)',
      },
    },
  },
  plugins: [],
}
