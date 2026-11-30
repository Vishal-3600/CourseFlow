/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        surface: '#f8f9ff',
        'surface-low': '#eff4ff',
        'surface-container': '#e5eeff',
        'surface-high': '#dce9ff',
        'surface-highest': '#d3e4fe',
        'on-surface': '#0b1c30',
        'on-surface-variant': '#434655',
        outline: '#737686',
        'outline-variant': '#c3c6d7',
        primary: '#004ac6',
        'primary-container': '#2563eb',
        'primary-fixed': '#dbe1ff',
        secondary: '#4b41e1',
        'secondary-container': '#645efb',
        tertiary: '#4d556b',
        error: '#ba1a1a',
      },
    },
  },
  plugins: [],
}
