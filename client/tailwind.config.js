export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { navy: { DEFAULT: '#101B2A', 700: '#1C2A3A', 600: '#26384d' }, gold: { DEFAULT: '#D7B56D', dark: '#b8975a' }, warm: '#F8F7F3', ink: '#2b2f36' },
      fontFamily: { serif: ['"Playfair Display"', '"Noto Kufi Arabic"', 'serif'], sans: ['Inter', '"Noto Kufi Arabic"', 'sans-serif'], hiero: ['"Noto Sans Egyptian Hieroglyphs"', '"Segoe UI Historic"', 'sans-serif'], translit: ['"Noto Sans"', '"Gentium Plus"', 'Cambria', '"DejaVu Sans"', 'sans-serif'] },
      keyframes: { fadeUp: { '0%': { opacity: 0, transform: 'translateY(12px)' }, '100%': { opacity: 1, transform: 'none' } } },
      animation: { fadeUp: 'fadeUp .5s ease both' },
    },
  },
  plugins: [],
};
