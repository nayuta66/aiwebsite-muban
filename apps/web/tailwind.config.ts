import baseConfig from 'tailwind-config'
import type { Config } from 'tailwindcss'

const colors = {
  primary: {
    light: '#a855f7', // 亮紫色
    DEFAULT: '#9333ea', // 主紫色
    dark: '#7e22ce', // 深紫色
  },
  secondary: {
    light: '#ec4899', // 亮粉色
    DEFAULT: '#db2777', // 主粉色
    dark: '#be185d', // 深粉色
  },
  background: {
    primary: '#0f111a', // 主背景色（深黑色）
    secondary: '#1e2028', // 次级背景色（稍浅黑色）
    card: 'rgba(35, 37, 45, 0.5)', // 卡片背景色
    input: 'rgba(45, 47, 55, 0.5)', // 输入框背景色
  },
  text: {
    primary: '#ffffff',
    secondary: '#9ca3af',
    disabled: '#6b7280',
  },
  border: {
    DEFAULT: '#2e313a',
    light: '#3e414a',
  },
  'gradient-purple-pink': {
    DEFAULT: 'linear-gradient(to right, #9f7aea, #ed64a6)', // 主色值
    bg: 'bg-gradient-to-r from-purple-500 to-pink-500', // 背景渐变
  },
  brand: {
    from: '#eff2b2', // 淡黄色（渐变起始）
    to: '#d5ffe8', // 薄荷绿（渐变结束）
    button: '#fff990', // 亮黄色按钮
  },
}

export default {
  theme: {
    extend: {
      colors,
      backgroundColor: colors,
      borderColor: colors,
      textColor: colors,
      backgroundImage: {
        'custom-gradient':
          'linear-gradient(208deg, rgba(134,235,140,1) 0%, rgba(138,240,110,1) 35%, rgba(161,250,92,1) 100%)',
        'gradient-purple-pink': 'linear-gradient(to right, #9f7aea, #ed64a6)',
        'brand-gradient':
          'linear-gradient(135deg, #eff2b2 0%, #d5ffe8 100%)',
      },
      transitionProperty: {
        default:
          'color, background-color, border-color, text-decoration-color, fill, stroke',
      },
      transitionDuration: {
        default: '300ms',
        slow: '500ms',
      },
      transitionTimingFunction: {
        default: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
      keyframes: {
        rotate: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-20px)' },
        },
        sway: {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        slideInLeft: {
          '0%': { transform: 'translateX(-100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideInTop: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        slideInBottom: {
          '0%': { transform: 'translateY(100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        moveAnimation: {
          from: {
            opacity: '0',
            transform: 'translateX(var(--translate-x, 0)) translateY(100px)',
          },
          to: {
            opacity: '1',
            transform: 'translateX(var(--translate-x, 0)) translateY(0)',
          },
        },
        marquee: {
          from: { transform: 'translateY(0)' },
          to: { transform: 'translateY(-50%)' },
        },
        'fade-in': {
          from: { opacity: '0', transform: 'translateY(10px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        dropdown: 'moveAnimation 0.5s ease-out forwards',
        'spin-slow': 'rotate 20s linear infinite',
        float: 'float 6s ease-in-out infinite',
        sway: 'sway 4s ease-in-out infinite',
        'slide-in-left': 'slideInLeft 1s ease-out forwards',
        'slide-in-right': 'slideInRight 1s ease-out forwards',
        'slide-in-top': 'slideInTop 1s ease-out forwards',
        'slide-in-bottom': 'slideInBottom 1s ease-out forwards',
        marquee: 'marquee var(--marquee-duration, 30s) linear infinite',
        'fade-in': 'fade-in 0.5s ease-out forwards',
      },
    },
  },
  presets: [baseConfig],
  content: ['./app/**/*.tsx', './modules/**/*.tsx'],
  safelist: ['ml-2', 'ml-4', 'ml-6', 'ml-8', 'ml-10'],
  plugins: [
    function ({ addUtilities }: { addUtilities: (utilities: any) => void }) {
      const newUtilities = {
        '.hide-scrollbar': {
          /* Chrome, Safari and Opera */
          '&::-webkit-scrollbar': {
            display: 'none',
          },
          /* IE, Edge and Firefox */
          '-ms-overflow-style': 'none',
          'scrollbar-width': 'none',
        },
      }
      addUtilities(newUtilities)
    },
  ],
} satisfies Config
