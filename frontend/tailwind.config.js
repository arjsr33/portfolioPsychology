export default {
  content: [
    './index.html',
    './interactive/index.html',
    './src/**/*.{js,jsx,ts,tsx}',
    './public/visual-psychology.html',
    './public/js/**/*.js',
    './responsive-psychology/responsive.html',
    './public/responsive-psychology/responsive.html',
    './public/responsive-psychology/js/**/*.js'
  ],
  theme: {
    extend: {
      colors: {
        mind: {
          teal: '#1F8A70',
          slate: '#7ED7F7',
          amber: '#F4C95D',
          sage: '#78D381',
          plum: '#8B5FBF',
          rose: '#C6454F',
          ink: '#07111C',
          surface: '#102235',
          shell: '#173149'
        }
      },
      fontFamily: {
        sans: ['Manrope', 'Segoe UI', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'Monaco', 'monospace']
      },
      keyframes: {
        'mind-shimmer': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' }
        },
        'mind-wave': {
          '0%, 100%': { transform: 'scaleX(0.82) scaleY(1)', opacity: '0.62' },
          '50%': { transform: 'scaleX(1.18) scaleY(2)', opacity: '1' }
        },
        'mind-toast-in': {
          '0%': { transform: 'translateY(12px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' }
        },
        'mind-modal-in': {
          '0%': { transform: 'translateY(18px) scale(0.97)', opacity: '0' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' }
        }
      },
      animation: {
        'mind-shimmer': 'mind-shimmer 2s ease-in-out infinite',
        'mind-wave': 'mind-wave 3s ease-in-out infinite',
        'mind-toast-in': 'mind-toast-in 260ms ease-out',
        'mind-modal-in': 'mind-modal-in 260ms ease-out'
      }
    }
  },
  plugins: []
};
