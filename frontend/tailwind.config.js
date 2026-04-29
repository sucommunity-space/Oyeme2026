/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          aqua:   "#9DDDD5",
          peach:  "#FEA486",
          white:  "#FFFFFF",
          black:  "#000000",
          cocoa:  "#423532",
          teal:   "#4ABEA6",
          orange: "#D15E37",
        },
      },
      fontFamily: {
        sans: ["Raleway", "ui-sans-serif", "system-ui"],
      },
      boxShadow: {
        soft: "0 6px 20px rgba(0,0,0,.08)",
      },
      borderRadius: {
        '2xl': "1.25rem",
      },
    },
    container: {
      center: true,
      padding: "1rem",
    },
  },
  plugins: [],
}
