/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#e9eef6',
        'paper-card': '#f8fafd',
        ink: '#152038',
        'ink-muted': '#51607a',
        prussian: '#0b2f78',
        'prussian-deep': '#071f54',
        cobalt: '#1c54b8',
        chrome: '#cbd5e6',
      },
      fontFamily: {
        display: ['"Syne"', 'sans-serif'],
        script: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
