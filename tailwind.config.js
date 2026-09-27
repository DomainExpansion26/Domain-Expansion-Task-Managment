/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts}",
  ],
  safelist: [
    "from-orange-500", "to-amber-600",
    "from-blue-600", "to-indigo-700",
    "from-purple-600", "to-pink-600",
    "from-emerald-600", "to-teal-700",
    "from-rose-600", "to-red-700",
    "from-cyan-600", "to-blue-700",
    "from-slate-700", "to-slate-900",
  ],
  theme: {
    extend: {
      colors: {
        background: "#F8FAFC",
        foreground: "#0F172A",
        surface: {
          50: "#FFFFFF",
          100: "#F8FAFC",
          200: "#F1F5F9",
          300: "#E2E8F0",
          border: "#E2E8F0",
          hover: "#F1F5F9",
        },
        brand: {
          orange: "#FF6200",
          orangeLight: "#FF8C42",
          orangeHover: "#E55800",
          purple: "#6D28D9",
          purpleLight: "#8B5CF6",
          cyan: "#06B6D4",
        },
        priority: {
          critical: "#EF4444",
          high: "#F97316",
          medium: "#EAB308",
          low: "#10B981",
        },
        status: {
          todo: "#64748B",
          inProgress: "#3B82F6",
          inReview: "#8B5CF6",
          blocked: "#EF4444",
          done: "#10B981",
        }
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        display: ["var(--font-outfit)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      animation: {
        "pulse-subtle": "pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "glow": "glow 2s ease-in-out infinite alternate",
      },
      keyframes: {
        glow: {
          "0%": { boxShadow: "0 0 15px rgba(255, 98, 0, 0.2)" },
          "100%": { boxShadow: "0 0 30px rgba(255, 98, 0, 0.5)" },
        }
      }
    },
  },
  plugins: [],
};
