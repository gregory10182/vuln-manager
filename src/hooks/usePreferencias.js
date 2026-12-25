import { useState } from "react";
import { FORMATOS_COPIA, TAMANOS_LOTE } from "../data/constants.js";

const CLAVE = "secassets.copia";
const INICIALES = { formato: "nombre", tamanoLote: 0 };

const leer = () => {
  try {
    const guardadas = { ...INICIALES, ...JSON.parse(localStorage.getItem(CLAVE)) };
    const validas =
      FORMATOS_COPIA.some((f) => f.id === guardadas.formato) && TAMANOS_LOTE.includes(guardadas.tamanoLote);
    return validas ? guardadas : INICIALES;
  } catch {
    return INICIALES;
  }
};

// Cómo prefiere copiar cada persona se recuerda en su navegador.
export function usePreferencias() {
  const [preferencias, setPreferencias] = useState(leer);

  const cambiar = (cambio) => {
    const nuevas = { ...preferencias, ...cambio };
    setPreferencias(nuevas);
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nuevas));
    } catch {
      // Sin almacenamiento disponible, la preferencia dura lo que dure la página.
    }
  };

  return [preferencias, cambiar];
}
