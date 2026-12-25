import { useState } from "react";
import { num } from "../utils/parchado.js";

const ALTO_BIEN = 52;
const ALTO_ERROR = 22;

const nombreDia = (d) => d.toLocaleDateString("es-CL", { weekday: "short", day: "numeric", month: "short" });

const alto = (valor, maximo, espacio) => (valor === 0 ? 0 : Math.max(3, (valor / maximo) * espacio));

// Lo que respondió bien crece hacia arriba y los errores hacia abajo. Comparten escala.
export const Actividad = ({ dias }) => {
  const [activo, setActivo] = useState(null);
  const maximo = Math.max(
    1,
    ...dias.map((d) => d.bien),
    ...dias.map((d) => (d.error * ALTO_BIEN) / ALTO_ERROR)
  );
  const maximoError = (maximo * ALTO_ERROR) / ALTO_BIEN;
  const dia = dias[activo ?? dias.length - 1];

  return (
    <figure className="min-w-0">
      <figcaption className="flex flex-wrap justify-between gap-x-4 text-sm">
        <span className="font-semibold">Últimos 14 días</span>
        <span className="text-noche-texto" aria-live="polite">
          {activo === null ? "Hoy" : nombreDia(dia.fecha)}:{" "}
          <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-noche-bien" />
          {num(dia.bien)} bien{" "}
          <span className="ml-1 mr-1 inline-block h-2 w-2 rounded-sm bg-noche-fallo" />
          {num(dia.error)} con error
        </span>
      </figcaption>
      <div className="mt-2 flex" onMouseLeave={() => setActivo(null)}>
        {dias.map((d, i) => (
          <button
            key={d.fecha.toISOString()}
            onMouseEnter={() => setActivo(i)}
            onFocus={() => setActivo(i)}
            onBlur={() => setActivo(null)}
            aria-label={`${nombreDia(d.fecha)}: ${num(d.bien)} bien, ${num(d.error)} con error`}
            className={`flex min-w-0 flex-1 cursor-default flex-col items-center rounded-sm ${
              activo === i ? "bg-white/10" : ""
            }`}
          >
            <span className="flex w-full items-end justify-center border-b border-noche-linea" style={{ height: ALTO_BIEN }}>
              <span className="w-3/5 max-w-4 rounded-t bg-noche-bien" style={{ height: alto(d.bien, maximo, ALTO_BIEN) }} />
            </span>
            <span className="flex w-full items-start justify-center" style={{ height: ALTO_ERROR }}>
              <span
                className="w-3/5 max-w-4 rounded-b bg-noche-fallo"
                style={{ height: alto(d.error, maximoError, ALTO_ERROR) }}
              />
            </span>
          </button>
        ))}
      </div>
    </figure>
  );
};
