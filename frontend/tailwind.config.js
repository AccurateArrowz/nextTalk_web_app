/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: "#C26D55",
        secondary: "#FDF8F5",
      },
    },
  },
  plugins: [],
};
