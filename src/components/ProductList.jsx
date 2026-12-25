import { CheckCircle } from "lucide-react";
import { StatusBadge } from "./StatusBadge.jsx";
import { PatchProgress } from "./PatchProgress.jsx";
import { PATCH_STATE } from "../data/constants.js";
import { estaListo } from "../utils/parchado.js";

const resumen = (conteo) =>
  [
    [conteo[PATCH_STATE.PENDING], "por tomar"],
    [conteo[PATCH_STATE.IN_PROGRESS], "en curso"],
    [conteo[PATCH_STATE.ERROR], "con error"],
  ]
    .filter(([n]) => n > 0)
    .map(([n, texto]) => `${n} ${texto}`)
    .join(" · ");

export const ProductList = ({ productos, seleccionado, onSelect }) => (
  <ul className="divide-y divide-gray-100">
    {productos.map((p) => {
      const activo = p.nombre === seleccionado;
      return (
        <li key={p.nombre}>
          <button
            onClick={() => onSelect(p.nombre)}
            aria-current={activo ? "true" : undefined}
            className={`w-full text-left px-4 py-3 border-l-4 transition-colors ${
              activo ? "bg-blue-50 border-blue-600" : "border-transparent hover:bg-gray-50"
            }`}
          >
            <span className="flex items-start justify-between gap-2">
              <span className="font-medium text-gray-900 text-sm">{p.nombre}</span>
              <StatusBadge status={p.severity} />
            </span>
            {p.kbs.length > 0 && (
              <span className="block text-xs font-mono text-gray-500 mt-0.5">
                {p.kbs.join(", ")}
              </span>
            )}
            <PatchProgress conteo={p.conteo} className="mt-2" />
            <span className="flex items-center gap-1 mt-1.5 text-xs text-gray-600">
              {estaListo(p.conteo) ? (
                <>
                  <CheckCircle size={14} className="text-green-600" />
                  {p.conteo.total} parchados hoy
                </>
              ) : (
                resumen(p.conteo)
              )}
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);
