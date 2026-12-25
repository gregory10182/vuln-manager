import { FORMATOS_COPIA, TAMANOS_LOTE } from "../data/constants.js";
import { num } from "../utils/parchado.js";

export const OpcionesCopia = ({ formato, tamanoLote, conLotes, onCambiar }) => (
  <div className="flex flex-wrap items-center gap-3 text-[15px]">
    <div role="radiogroup" aria-label="Qué copiar" className="inline-flex overflow-hidden rounded-md border border-tinta/35">
      {FORMATOS_COPIA.map((f) => (
        <label
          key={f.id}
          className={`cursor-pointer border-l border-tinta/35 px-3 py-1.5 font-medium first:border-l-0 has-[:focus-visible]:underline ${
            formato === f.id ? "bg-tinta text-white" : "bg-white hover:bg-fondo"
          }`}
        >
          <input
            type="radio"
            name="formato-copia"
            className="sr-only"
            checked={formato === f.id}
            onChange={() => onCambiar({ formato: f.id })}
          />
          {f.label}
        </label>
      ))}
    </div>
    {conLotes && (
      <label className="flex items-center gap-2">
        <span className="sr-only">Tamaño del lote</span>
        <select
          value={tamanoLote}
          onChange={(e) => onCambiar({ tamanoLote: Number(e.target.value) })}
          className="campo py-1.5"
        >
          {TAMANOS_LOTE.map((n) => (
            <option key={n} value={n}>
              {n === 0 ? "Todos de una vez" : `En lotes de ${num(n)}`}
            </option>
          ))}
        </select>
      </label>
    )}
  </div>
);
