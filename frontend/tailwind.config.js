/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#15252B",
          soft: "#3A4F57",
          muted: "#6B7F86",
        },
        primary: {
          DEFAULT: "#0EA897",
          dark: "#0B8576",
          soft: "#D6F0EC",
        },
        surface: "#FFFFFF",
        canvas: "#EEF3F2",
        line: "#DCE5E3",
        // tooth condition semantics
        tooth: {
          healthy: "#C6D2CE",
          caries: "#E8924A",
          filling: "#5B8DEF",
          removed: "#B23B3B",
          implant: "#8B5CF6",
        },
        status: {
          scheduled: "#5B8DEF",
          completed: "#0EA897",
          cancelled: "#B23B3B",
        },
      },
      fontFamily: {
        display: ['"Sora"', "system-ui", "sans-serif"],
        sans: ['"Inter"', "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(21,37,43,0.04), 0 8px 24px -12px rgba(21,37,43,0.12)",
        pop: "0 12px 40px -8px rgba(21,37,43,0.28)",
      },
      borderRadius: { xl: "14px", "2xl": "20px" },
    },
  },
  plugins: [],
};
