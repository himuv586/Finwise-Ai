/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'fw-bg-dark': '#0B1E16',
        'fw-bg-mid': '#0F2A1F',
        'fw-bg-light': '#122E22',
        'fw-green': '#7DFF9B',
        'fw-green-mid': '#66E38A',
        'fw-green-light': '#A3FF6B',
        'fw-text': '#FFFFFF',
        'fw-text-muted': '#D1D5DB',
        'fw-text-subtle': '#9CA3AF',
      },
      backgroundImage: {
        'fw-gradient': 'linear-gradient(135deg, #0B1E16, #0F2A1F, #122E22)',
        'btn-gradient': 'linear-gradient(135deg, #66E38A, #A3FF6B)',
        'card-gradient': 'linear-gradient(135deg, rgba(125,255,155,0.05), rgba(125,255,155,0.02))',
      },
      boxShadow: {
        'glow': '0 0 20px rgba(125,255,155,0.4)',
        'glow-sm': '0 0 10px rgba(125,255,155,0.25)',
        'card': '0 4px 24px rgba(0,0,0,0.4)',
      },
      backdropBlur: {
        'card': '12px',
      },
      fontFamily: {
        'display': ['"Syne"', 'sans-serif'],
        'body': ['"DM Sans"', 'sans-serif'],
        'mono': ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'float': 'float 3s ease-in-out infinite',
        'slide-up': 'slideUp 0.4s ease-out',
        'fade-in': 'fadeIn 0.3s ease-out',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 10px rgba(125,255,155,0.3)' },
          '50%': { boxShadow: '0 0 30px rgba(125,255,155,0.7)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
