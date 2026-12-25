import { useState } from "react";
import { MostrarMas } from "./MostrarMas.jsx";
import { FILAS_POR_PAGINA, PATCH_STATE } from "../data/constants.js";
import { formatDia, formatHora } from "../utils/parchado.js";

const nota = (e) => {
  if (e.error) return <span className="text-fallo">{e.errorDescription}</span>;
  if (e.lastPatched && e.estado !== PATCH_STATE.PATCHED) {
    return <span className="font-medium">Parchado el {formatDia(e.lastPatched)}, sigue vulnerable</span>;
  }
  return <span className="text-tinta-suave">{e.os}</span>;
};

const Marcas = ({ equipo, resultado, onMarcar }) => (
  <>
    <div className="inline-flex overflow-hidden rounded-md border border-tinta/35 bg-white text-sm font-medium">
      <button
        aria-pressed={resultado?.ok === true}
        onClick={() => onMarcar(equipo.id, { ok: true, mensaje: "" })}
        className={`px-2.5 py-1 ${resultado?.ok === true ? "bg-bien text-white" : "hover:bg-bien-claro"}`}
      >
        Bien
      </button>
      <button
        aria-pressed={resultado?.ok === false}
        onClick={() => resultado?.ok !== false && onMarcar(equipo.id, { ok: false, mensaje: "" })}
        className={`border-l border-tinta/35 px-2.5 py-1 ${
          resultado?.ok === false ? "bg-fallo text-white" : "hover:bg-fallo-claro"
        }`}
      >
        Error
      </button>
    </div>
    {resultado?.ok === false && (
      <input
        list="motivos-error"
        aria-label={`Motivo del error en ${equipo.name}`}
        placeholder="Motivo del error"
        value={resultado.mensaje}
        onChange={(e) => onMarcar(equipo.id, { ok: false, mensaje: e.target.value })}
        className="campo mt-1.5 block w-full py-1 text-sm"
      />
    )}
  </>
);

export const TablaEquipos = ({ equipos, seleccion, onSeleccionar, mostrarAnalista, resultados, onMarcar }) => {
  const [visibles, setVisibles] = useState(FILAS_POR_PAGINA);
  const todos = equipos.length > 0 && equipos.every((e) => seleccion.has(e.id));

  const alternar = (id) => {
    const nueva = new Set(seleccion);
    if (!nueva.delete(id)) nueva.add(id);
    onSeleccionar(nueva);
  };

  return (
    <>
      <table className="w-full text-left text-[15px]">
        <thead className="sticky top-0 z-10 bg-white text-sm text-tinta-suave shadow-[inset_0_-1px_0_#10292F]">
          <tr>
            <th className="w-10 py-2 pl-4">
              <input
                type="checkbox"
                className="casilla align-middle"
                aria-label="Seleccionar todos"
                checked={todos}
                onChange={() => onSeleccionar(todos ? new Set() : new Set(equipos.map((e) => e.id)))}
              />
            </th>
            <th className="py-2 pr-4 font-medium">Equipo</th>
            <th className="hidden py-2 pr-4 font-medium sm:table-cell">IP</th>
            {mostrarAnalista && <th className="py-2 pr-4 font-medium">Analista</th>}
            {onMarcar && <th className="hidden py-2 pr-4 font-medium 2xl:table-cell">Copiado</th>}
            <th className="hidden py-2 pr-4 text-right font-medium sm:table-cell">Días</th>
            {onMarcar && <th className="w-44 py-2 pr-4 font-medium">Resultado</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-linea">
          {equipos.slice(0, visibles).map((e) => (
            <tr key={e.id} className={`align-top ${seleccion.has(e.id) ? "bg-petroleo-claro" : "hover:bg-fondo"}`}>
              <td className="py-2 pl-4">
                <input
                  type="checkbox"
                  className="casilla mt-1"
                  aria-label={`Seleccionar ${e.name}`}
                  checked={seleccion.has(e.id)}
                  onChange={() => alternar(e.id)}
                />
              </td>
              <td className="py-2 pr-4 leading-snug">
                <p className="font-semibold">{e.name}</p>
                <p className="text-sm">{nota(e)}</p>
              </td>
              <td className="hidden py-2 pr-4 sm:table-cell">{e.ip}</td>
              {mostrarAnalista && <td className="py-2 pr-4">{e.analyst}</td>}
              {onMarcar && <td className="hidden py-2 pr-4 2xl:table-cell">{formatHora(e.tomadoEn)}</td>}
              <td className="hidden py-2 pr-4 text-right sm:table-cell">{e.diasAbierto}</td>
              {onMarcar && (
                <td className="py-1.5 pr-4">
                  <Marcas equipo={e} resultado={resultados.get(e.id)} onMarcar={onMarcar} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <MostrarMas visibles={visibles} total={equipos.length} onClick={() => setVisibles(visibles + FILAS_POR_PAGINA)} />
    </>
  );
};
