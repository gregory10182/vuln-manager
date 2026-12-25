import { useSyncExternalStore } from "react";

const suscribir = (avisar) => {
  window.addEventListener("hashchange", avisar);
  return () => window.removeEventListener("hashchange", avisar);
};

const leer = () => window.location.hash;

export const irA = (...partes) => {
  window.location.hash = "/" + partes.map(encodeURIComponent).join("/");
};

const decodificar = (parte) => {
  try {
    return decodeURIComponent(parte);
  } catch {
    return "";
  }
};

// La dirección (#/equipos/12) guarda en qué pantalla se está, para que funcione el botón Atrás.
export function useRuta() {
  const [seccion = "hoy", detalle = null] = useSyncExternalStore(suscribir, leer)
    .replace(/^#\/?/, "")
    .split("/")
    .filter(Boolean)
    .map(decodificar);
  return { seccion, detalle };
}
