import { ETAPAS } from "../data/constants.js";
import { num } from "../utils/parchado.js";

// Los equipos del producto como una sola franja: cada tramo es una etapa y ocupa
// según cuántos equipos tiene. También sirve para elegir qué etapa ver.
export const Etapas = ({ conteo, etapa, onElegir }) => (
  <div role="tablist" aria-label="Etapas del parchado" className="grid grid-cols-2 gap-1 sm:flex">
    {ETAPAS.map(({ estado, label, bloque }) => {
      const activa = etapa === estado;
      const vacia = conteo[estado] === 0;
      return (
        <button
          key={estado}
          role="tab"
          aria-selected={activa}
          onClick={() => onElegir(estado)}
          style={{ flexGrow: conteo[estado], flexBasis: 0 }}
          className={`relative min-w-[9rem] px-4 pb-4 pt-3 text-left transition-[flex-grow] duration-500 first:rounded-l-md last:rounded-r-md ${
            vacia ? "bg-white text-tinta-suave ring-1 ring-inset ring-linea" : bloque
          }`}
        >
          <span className="block text-3xl font-bold leading-tight">{num(conteo[estado])}</span>
          <span className="block font-medium">{label}</span>
          {activa && <span className="absolute inset-x-0 bottom-0 h-1 sm:-bottom-2 sm:rounded-full bg-tinta" />}
        </button>
      );
    })}
  </div>
);
