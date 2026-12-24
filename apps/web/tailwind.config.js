/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        // WORKORA colours (Soft Sage theme). This is the only place to change them.
        // "ink" is the readable text colour on that colour's tint.
        // Greys use Tailwind's slate, which already matches the WORKORA greys except these two.
        "slate": { 600: "#64748B", 700: "#172033" },
        "primary": { DEFAULT: "#668477", hover: "#506F62", tint: "#E6ECE9" },
        "navy": "#202C39",
        "canvas": "#F7F8F5",
        // Brand accents, for charts and illustrations. Primary Blue is "info" below.
        "brand": { navy: "#172B4D", sky: "#63B3ED", teal: "#14B8A6" },
        "ink": "#172033",
        "success": { DEFAULT: "#16A36A", tint: "#E8F7F0", ink: "#005232" },
        "warning": { DEFAULT: "#E99A22", tint: "#FEF5E7", ink: "#653E00" },
        "danger": { DEFAULT: "#DC4545", tint: "#FDECEC", ink: "#910717" },
        "info": { DEFAULT: "#3478F6", tint: "#EEF4FF", ink: "#1D4ED8" },
      },
      fontFamily: {
        "display": ["Plus Jakarta Sans", "Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        "sans": ["Inter", "-apple-system", "BlinkMacSystemFont", "sans-serif"]
      },
      fontWeight: {
        normal: '400',
        medium: '500',
        semibold: '600',
        bold: '600',
        extrabold: '600',
        black: '700',
      },
      borderRadius: {
        "DEFAULT": "0.25rem",
        "lg": "0.5rem",
        "xl": "0.75rem",
        "full": "9999px"
      },
    },
  },
  plugins: [],
}
