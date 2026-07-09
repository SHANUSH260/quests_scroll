/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        gold: '#F4C430',
        'gold-bright': '#FFD700',
        orange: '#E67E22',
        brick: '#E74C3C',
        emerald: '#2ECC71',
        'sky-retro': '#4DA6FF',
        'dark-blue': '#1A3A52',
        cream: '#FFF8E7',
        wood: '#6B4F3A',
        stone: '#8E6E53',
      },
      fontFamily: {
        pixel: ['"Press Start 2P"', 'monospace'],
        righteous: ['Righteous', 'sans-serif'],
        fredoka: ['Fredoka', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
