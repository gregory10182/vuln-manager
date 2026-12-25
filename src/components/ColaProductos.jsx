import { Copy } from "lucide-react";
import { Barra } from "./Barra.jsx";
import { Gravedad } from "./Gravedad.jsx";
import { PATCH_STATE } from "../data/constants.js";
import { estaListo, num } from "../utils/parchado.js";

const detalle = (conteo) => {
  if (estaListo(conteo)) return "Listo por hoy";
  const partes = [
    [conteo[PATCH_STATE.IN_PROGRESS], "en curso"],
    [conteo[PATCH_STATE.ERROR], "con error"],
    [conteo[PATCH_STATE.PENDING], "pendientes"],
  ].filter(([n]) => n > 0);
  return partes.map(([n, t]) => `${num(n)} ${t}`).join(", ");
};

export const ColaProductos = ({ productos, elegido, onElegir, onCopiar, ocupado, tamanoLote }) => {
  const maximo = Math.max(0, ...productos.map((p) => p.equipos.length));
  return (
    <ul className="divide-y divide-linea">
      {productos.map((p) => {
        const pendientes = p.conteo[PATCH_STATE.PENDING];
        const aCopiar = tamanoLote ? Math.min(tamanoLote, pendientes) : pendientes;
        const activo = p.nombre === elegido;
        return (
          <li key={p.nombre} className={`relative ${activo ? "bg-petroleo-claro" : "hover:bg-fondo"}`}>
            <button
              onClick={() => onElegir(p.nombre)}
              aria-current={activo ? "true" : undefined}
              className={`block w-full px-4 pt-3 text-left ${onCopiar && pendientes > 0 ? "pb-4" : "pb-3"}`}
            >
              <span className="flex items-center gap-2">
                <Gravedad severity={p.severity} />
                <span className="font-semibold">{p.nombre}</span>
              </span>
              <span className="block text-sm text-tinta-suave">
                {p.kbs.length > 0 && `${p.kbs.join(", ")}, `}
                {p.kbs.length > 0 ? "hasta" : "Hasta"} {p.diasAbierto} días
              </span>
              <span className="mt-1.5 block">
                <Barra conteo={p.conteo} maximo={maximo} />
              </span>
              <span className={`mt-1.5 block text-sm ${onCopiar && pendientes > 0 ? "min-h-6 pr-32" : ""}`}>
                {detalle(p.conteo)}
              </span>
            </button>
            {onCopiar && pendientes > 0 && (
              <button
                onClick={() => onCopiar(p)}
                disabled={ocupado}
                aria-label={`Copiar ${num(aCopiar)} equipos vulnerables de ${p.nombre}`}
                title="Copia los equipos y los deja en curso"
                className="boton-secundario absolute bottom-2.5 right-3 px-2.5 py-1 text-sm"
              >
                <Copy size={15} /> Copiar {num(aCopiar)}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
};
