import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        poppins: ['Poppins', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
        clinton: ['Clinton', 'sans-serif'],
        display: ['Outfit', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      colors: {
        primary: {
          DEFAULT: '#1A2BC2',
          hover: '#0D0D52',
        },
        navy: {
          DEFAULT: '#0D0D52',
          light: '#181870',
        },
        accent: {
          DEFAULT: '#4F6AFF',
          glow: '#6B83FF',
        },
      },
      fontSize: {
        'hero-desktop': ['64px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        'hero-mobile': ['40px', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
        'section-desktop': ['48px', { lineHeight: '1.3', letterSpacing: '-0.01em' }],
        'section-mobile': ['32px', { lineHeight: '1.3', letterSpacing: '-0.01em' }],
        'subsection-desktop': ['28px', { lineHeight: '1.4' }],
        'subsection-mobile': ['24px', { lineHeight: '1.4' }],
      },
    },
  },
  plugins: [],
}
export default config

