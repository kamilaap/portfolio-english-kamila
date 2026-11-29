/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#39334A",
        "pastel-pink": "#FCE7F3",
        "pastel-blue": "#DBEAFE",
        "pastel-mint": "#D1FAE5",
        "pastel-lavender": "#EDE9FE"
      },
      boxShadow: { soft: "0 8px 24px rgba(148, 113, 160, 0.10)" }
    }
  },
  plugins: []
};
