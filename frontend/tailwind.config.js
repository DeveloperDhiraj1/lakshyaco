/** @type {import('tailwindcss').Config} */
import animate from 'tailwindcss-animate';

export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        orange: {
          50: '#fffdf5',
          100: '#fbf2d6',
          200: '#f3e2ac',
          300: '#e8cf7d',
          400: '#d9b752',
          500: '#c99f32',
          600: '#ad8125',
          700: '#8a641f',
          800: '#70501f',
          900: '#60451d',
        },
        blue: {
          50: '#f5f8fc',
          100: '#e8eef6',
          200: '#d0dbe9',
          300: '#adbed4',
          400: '#829bb9',
          500: '#5e7698',
          600: '#405a7d',
          700: '#29456d',
          800: '#1d3657',
          900: '#162744',
        },
        purple: {
          50: '#f5f8fc',
          100: '#e8eef6',
          200: '#d0dbe9',
          300: '#adbed4',
          400: '#829bb9',
          500: '#5e7698',
          600: '#405a7d',
          700: '#29456d',
          800: '#1d3657',
          900: '#162744',
        },
        violet: {
          50: '#fffdf5',
          100: '#fbf2d6',
          200: '#f3e2ac',
          300: '#e8cf7d',
          400: '#d9b752',
          500: '#c99f32',
          600: '#ad8125',
          700: '#8a641f',
          800: '#70501f',
          900: '#60451d',
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
          50: '#fffdf5',
          100: '#fbf2d6',
          200: '#f3e2ac',
          300: '#e8cf7d',
          400: '#d9b752',
          500: '#c99f32',
          600: '#ad8125',
          700: '#8a641f',
          800: '#70501f',
          900: '#60451d',
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        success: {
          DEFAULT: "hsl(var(--success))",
          foreground: "hsl(var(--success-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        dark: {
          50: '#57749c',
          100: '#253145',
          200: '#1f2937',
          300: '#0b1d20',
          400: '#272158',
        },
        neon: {
          blue: '#29456d',
          cyan: '#d8b052',
          purple: '#c99f32',
          violet: '#a8791d',
          pink: '#d8b052',
        },
        ink: {
          900: '#05060e',
          800: '#0a0c1a',
          700: '#0f1226',
          600: '#151935',
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        heading: ['Space Grotesk', 'Inter', 'sans-serif'],
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      boxShadow: {
        'glass': '0 18px 50px -24px rgba(15, 23, 42, 0.3)',
        'glass-light': '0 12px 36px -18px rgba(15, 23, 42, 0.12)',
        'neon-blue': '0 8px 24px rgba(22,39,68,0.16), 0 0 36px rgba(201,159,50,0.12)',
        'neon-purple': '0 8px 24px rgba(22,39,68,0.12), 0 0 36px rgba(201,159,50,0.1)',
        'card-lift': '0 20px 40px -15px rgba(22, 39, 68, 0.16)',
        'soft': '0 4px 24px -4px hsl(var(--foreground) / 0.08)',
      },
      backgroundImage: {
        'mesh-dark': 'radial-gradient(at 20% 20%, rgba(201,159,50,0.14) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(22,39,68,0.3) 0px, transparent 50%), radial-gradient(at 0% 80%, rgba(201,159,50,0.08) 0px, transparent 50%), radial-gradient(at 80% 100%, rgba(22,39,68,0.16) 0px, transparent 50%)',
        'mesh-light': 'radial-gradient(at 20% 20%, rgba(201,159,50,0.09) 0px, transparent 50%), radial-gradient(at 80% 0%, rgba(22,39,68,0.045) 0px, transparent 50%), radial-gradient(at 0% 80%, rgba(201,159,50,0.04) 0px, transparent 50%)',
        'grid-fade': 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
        'gradient-primary': 'linear-gradient(135deg, #e6c45f 0%, #bd8d28 100%)',
        'gradient-blue-purple': 'linear-gradient(135deg, #162744 0%, #29456d 56%, #c99f32 100%)',
      },
      backgroundSize: {
        'grid': '40px 40px',
      },
      keyframes: {
        'float-slow': {
          '0%,100%': { transform: 'translateY(0) translateX(0) rotate(0)' },
          '50%': { transform: 'translateY(-30px) translateX(15px) rotate(8deg)' },
        },
        'float-fast': {
          '0%,100%': { transform: 'translateY(0) translateX(0)' },
          '50%': { transform: 'translateY(-15px) translateX(-10px)' },
        },
        'pulse-glow': {
          '0%,100%': { boxShadow: '0 0 20px rgba(245,158,11,0.2)' },
          '50%': { boxShadow: '0 0 40px rgba(217,119,6,0.3)' },
        },
        'gradient-shift': {
          '0%,100%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
        },
        'shimmer': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
      },
      animation: {
        'float-slow': 'float-slow 12s ease-in-out infinite',
        'float-fast': 'float-fast 8s ease-in-out infinite',
        'pulse-glow': 'pulse-glow 4s ease-in-out infinite',
        'gradient-shift': 'gradient-shift 8s ease infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
        'spin-slow': 'spin-slow 30s linear infinite',
      },
    },
  },
  plugins: [animate],
}
