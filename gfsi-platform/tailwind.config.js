/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['var(--font-body)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'monospace'],
      },
      colors: {
        cgf: {
          50:  '#f0f4ff',
          100: '#e0eaff',
          200: '#c0d3ff',
          300: '#93b4ff',
          400: '#5f8fff',
          500: '#3668f5',
          600: '#2050e8',
          700: '#1a3fd4',
          800: '#1b35ab',
          900: '#1b3087',
          950: '#141f54',
        },
        gfsi: {
          DEFAULT: '#00843D',
          light: '#4caf76',
          dark: '#005a2b',
        },
        ssci: {
          DEFAULT: '#0072CE',
          light: '#4fa3e3',
          dark: '#004f8f',
        },
        slate: {
          925: '#0d1424',
        }
      },
      animation: {
        'fade-in': 'fadeIn 0.4s ease-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'pulse-slow': 'pulse 3s infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(16px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
}
