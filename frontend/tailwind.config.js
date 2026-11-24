/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        pastel: {
          bg: "#F0F8FF",
          card: "#FFFFFF",
          primary: "#5BA4E6",
          secondary: "#87CEFA",
          accent: "#E3F2FD",
          text: "#1E3A5F",
        },
      },
      fontFamily: {
        sans: ["'Nunito'", "'Inter'", "sans-serif"],
      },
    },
  },
  plugins: [],
};
