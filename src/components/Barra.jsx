import { ETAPAS } from "../data/constants.js";

// El largo de la barra representa cuántos equipos hay respecto del mayor de la lista;
// los colores, en qué etapa están.
export const Barra = ({ conteo, maximo }) => (
  <span
    role="img"
    aria-label={ETAPAS.map(({ estado, label }) => `${label}: ${conteo[estado]}`).join(", ")}
    className="flex h-2.5 min-w-2 overflow-hidden rounded-sm"
    style={{ width: `${maximo ? (conteo.total / maximo) * 100 : 0}%` }}
  >
    {ETAPAS.map(({ estado, color }) => (
      <span
        key={estado}
        className={`${color} transition-[flex-grow] duration-500`}
        style={{ flexGrow: conteo[estado], flexBasis: 0 }}
      />
    ))}
  </span>
);

export const Leyenda = () => (
  <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-tinta-suave">
    {ETAPAS.map(({ estado, label, color }) => (
      <li key={estado} className="flex items-center gap-2">
        <span className={`h-3 w-3 rounded-sm ${color}`} />
        {label}
      </li>
    ))}
  </ul>
);
