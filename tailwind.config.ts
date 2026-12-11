import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "var(--background)",
        foreground: "var(--foreground)",
      },
      keyframes: {
        // Alterna la foto de inicio y la de final de un ejercicio, como un GIF
        alternar: {
          "0%, 40%": { opacity: "0" },
          "50%, 90%": { opacity: "1" },
          "100%": { opacity: "0" },
        },
        aparecer: {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "scale(0.96)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        pop: {
          "0%": { opacity: "0", transform: "scale(0.4)" },
          "60%": { opacity: "1", transform: "scale(1.12)" },
          "100%": { transform: "scale(1)" },
        },
        sacudir: {
          "0%, 100%": { transform: "translateX(0)" },
          "20%, 60%": { transform: "translateX(-10px)" },
          "40%, 80%": { transform: "translateX(10px)" },
        },
        brillo: {
          "0%, 100%": { opacity: "0.6", transform: "translateX(-50%) scale(1)" },
          "50%": { opacity: "1", transform: "translateX(-50%) scale(1.15)" },
        },
        cursor: { "0%, 100%": { opacity: "1" }, "50%": { opacity: "0" } },
        kenburns: {
          from: { transform: "scale(1.15) translate(0, 0)" },
          to: { transform: "scale(1) translate(-1%, -1%)" },
        },
        subir: {
          from: { opacity: "0", transform: "translateY(110%)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        flotar: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(8px)" },
        },
        destello: {
          from: { transform: "translateX(-120%) skewX(-20deg)" },
          to: { transform: "translateX(220%) skewX(-20deg)" },
        },
        // Papelitos del festejo de logros (giro y deriva por pieza con variables CSS)
        confeti: {
          "0%": { transform: "translate3d(0, -10vh, 0) rotate(var(--giro, 0deg))", opacity: "1" },
          "100%": { transform: "translate3d(var(--deriva, 0px), 105vh, 0) rotate(calc(var(--giro, 0deg) + 720deg))", opacity: "0.9" },
        },
        latido: {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(220, 38, 38, 0.55)" },
          "50%": { boxShadow: "0 0 0 14px rgba(220, 38, 38, 0)" },
        },
      },
      animation: {
        alternar: "alternar 2.4s ease-in-out infinite",
        aparecer: "aparecer 0.6s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.3s ease-out both",
        pop: "pop 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        sacudir: "sacudir 0.45s ease-in-out",
        brillo: "brillo 6s ease-in-out infinite",
        cursor: "cursor 1s step-end infinite",
        kenburns: "kenburns 18s ease-out both",
        subir: "subir 0.9s cubic-bezier(0.22, 1, 0.36, 1) both",
        flotar: "flotar 2s ease-in-out infinite",
        destello: "destello 2.8s ease-in-out infinite",
        latido: "latido 2.2s ease-out infinite",
        confeti: "confeti 3s cubic-bezier(0.25, 0.6, 0.5, 1) both",
      },
    },
  },
  plugins: [],
} satisfies Config;
