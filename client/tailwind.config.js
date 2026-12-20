/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Семантические цвета темы: значения берутся из CSS-переменных,
        // поэтому переключаются классом .theme-light на <html>
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        faint: 'rgb(var(--c-faint) / <alpha-value>)',
        line: 'rgb(var(--c-line) / <alpha-value>)',
        card: 'rgb(var(--c-card) / <alpha-value>)',
        deep: 'rgb(var(--c-deep) / <alpha-value>)',
        shell: 'rgb(var(--c-shell) / <alpha-value>)',
        sunken: 'rgb(var(--c-sunken) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
