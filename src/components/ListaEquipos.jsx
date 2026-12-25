import { useState } from "react";
import { MostrarMas } from "./MostrarMas.jsx";
import { FILAS_POR_PAGINA, PATCH_STATE } from "../data/constants.js";
import { formatDia } from "../utils/parchado.js";

const Nota = ({ equipo }) => {
  if (equipo.error) return <p className="text-fallo">Último error: {equipo.errorDescription}</p>;
  if (equipo.lastPatched && equipo.estado !== PATCH_STATE.PATCHED) {
    return <p className="font-medium text-tinta">Se parchó el {formatDia(equipo.lastPatched)} y sigue vulnerable</p>;
  }
  return null;
};

const Resultado = ({ equipo, resultado, onMarcar }) => (
  <div>
    <div className="inline-flex overflow-hidden rounded-md border border-tinta/35 bg-white">
      <button
        aria-pressed={resultado?.ok === true}
        onClick={() => onMarcar(equipo.id, { ok: true, mensaje: "" })}
        className={`px-3 py-1.5 font-medium ${resultado?.ok === true ? "bg-bien text-white" : "hover:bg-bien-claro"}`}
      >
        Bien
      </button>
      <button
        aria-pressed={resultado?.ok === false}
        onClick={() => resultado?.ok !== false && onMarcar(equipo.id, { ok: false, mensaje: "" })}
        className={`border-l border-tinta/35 px-3 py-1.5 font-medium ${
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
        className="campo mt-2 block w-full py-1.5"
      />
    )}
  </div>
);

export const ListaEquipos = ({ equipos, seleccion, onSeleccionar, mostrarAnalista, resultados, onMarcar }) => {
  const [visibles, setVisibles] = useState(FILAS_POR_PAGINA);
  const todos = equipos.length > 0 && equipos.every((e) => seleccion.has(e.id));

  const alternar = (id) => {
    const nueva = new Set(seleccion);
    if (!nueva.delete(id)) nueva.add(id);
    onSeleccionar(nueva);
  };

  return (
    <>
      <table className="w-full text-left">
        <thead className="border-b-2 border-tinta text-tinta-suave">
          <tr>
            {onSeleccionar && (
              <th className="w-10 py-2 pl-1">
                <input
                  type="checkbox"
                  className="casilla align-middle"
                  aria-label="Seleccionar todos"
                  checked={todos}
                  onChange={() => onSeleccionar(todos ? new Set() : new Set(equipos.map((e) => e.id)))}
                />
              </th>
            )}
            <th className="py-2 pr-4 font-medium">Equipo</th>
            <th className="hidden py-2 pr-4 font-medium md:table-cell">IP</th>
            <th className="hidden py-2 pr-4 font-medium lg:table-cell">Usuario</th>
            {mostrarAnalista && <th className="py-2 pr-4 font-medium">Analista</th>}
            <th className="hidden py-2 pr-4 text-right font-medium sm:table-cell">Días abierta</th>
            {onMarcar && <th className="w-56 py-2 pl-4 font-medium">Resultado</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-linea">
          {equipos.slice(0, visibles).map((e) => (
            <tr key={e.id} className={`align-top ${seleccion?.has(e.id) ? "bg-petroleo-claro" : ""}`}>
              {onSeleccionar && (
                <td className="py-3 pl-1">
                  <input
                    type="checkbox"
                    className="casilla mt-0.5"
                    aria-label={`Seleccionar ${e.name}`}
                    checked={seleccion.has(e.id)}
                    onChange={() => alternar(e.id)}
                  />
                </td>
              )}
              <td className="py-3 pr-4">
                <p className="font-semibold">{e.name}</p>
                <p className="text-sm text-tinta-suave">{e.os}</p>
                <Nota equipo={e} />
              </td>
              <td className="hidden py-3 pr-4 md:table-cell">{e.ip}</td>
              <td className="hidden py-3 pr-4 lg:table-cell">{e.user}</td>
              {mostrarAnalista && <td className="py-3 pr-4">{e.analyst}</td>}
              <td className="hidden py-3 pr-4 text-right sm:table-cell">{e.diasAbierto}</td>
              {onMarcar && (
                <td className="py-2.5 pl-4">
                  <Resultado equipo={e} resultado={resultados.get(e.id)} onMarcar={onMarcar} />
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <MostrarMas
        visibles={visibles}
        total={equipos.length}
        onClick={() => setVisibles(visibles + FILAS_POR_PAGINA)}
      />
    </>
  );
};
