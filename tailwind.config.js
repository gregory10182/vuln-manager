/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Distingue 0/O y 1/l/I, clave para leer nombres de equipos.
        sans: ['"Atkinson Hyperlegible Next Variable"', "system-ui", "sans-serif"],
      },
      colors: {
        tinta: { DEFAULT: "#10292F", suave: "#4A6268" },
        petroleo: { DEFAULT: "#0B4A57", oscuro: "#073640", noche: "#0A3640", claro: "#DCEBED" },
        fondo: "#F1F5F5",
        linea: "#D3DEDF",
        // Los colores vivos se reservan para el estado de un equipo.
        pendiente: "#CBD8DA",
        curso: { DEFAULT: "#F4B61A", claro: "#FEF4D8" },
        fallo: { DEFAULT: "#C2362B", claro: "#FBE9E7" },
        bien: { DEFAULT: "#1B7A4B", claro: "#E2F2E9" },
        // Los mismos estados, ajustados para verse sobre el fondo oscuro del resumen.
        noche: { bien: "#26B38C", fallo: "#D94A3D", linea: "#2B5760", texto: "#A9C4C9" },
      },
    },
  },
  plugins: [],
};
