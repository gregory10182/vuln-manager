import { SEVERITY_LABEL } from "../data/constants.js";

const NIVEL = { Low: 1, Medium: 2, High: 3, Critical: 4 };

// Medidor de cuatro niveles: se lee de un vistazo sin usar los colores de estado.
export const Gravedad = ({ severity, conTexto = false }) => {
  const nivel = NIVEL[severity] || 0;
  const texto = SEVERITY_LABEL[severity] || "Sin gravedad";
  return (
    <span className="inline-flex items-center gap-1.5" title={`Gravedad: ${texto.toLowerCase()}`}>
      <span role="img" aria-label={`Gravedad ${texto.toLowerCase()}`} className="flex items-end gap-0.5">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            style={{ height: 4 + n * 2.5 }}
            className={`w-1 rounded-sm ${n <= nivel ? "bg-tinta" : "bg-pendiente"}`}
          />
        ))}
      </span>
      {conTexto && texto}
    </span>
  );
};
