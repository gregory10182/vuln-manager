import { PATCH_STATE } from "../data/constants.js";

const SEGMENTOS = [
  [PATCH_STATE.PATCHED, "bg-green-500", "parchados hoy"],
  [PATCH_STATE.IN_PROGRESS, "bg-blue-500", "en curso"],
  [PATCH_STATE.ERROR, "bg-red-500", "con error"],
];

export const PatchProgress = ({ conteo, className = "" }) => (
  <span
    role="img"
    aria-label={SEGMENTOS.map(([estado, , texto]) => `${conteo[estado]} ${texto}`).join(", ") + ` de ${conteo.total}`}
    className={`flex h-1.5 bg-gray-200 rounded-full overflow-hidden ${className}`}
  >
    {SEGMENTOS.map(([estado, color]) => (
      <span
        key={estado}
        className={color}
        style={{ width: `${conteo.total ? (conteo[estado] / conteo.total) * 100 : 0}%` }}
      />
    ))}
  </span>
);
