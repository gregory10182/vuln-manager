import { useState } from "react";
import { Copy } from "lucide-react";
import { MostrarMas } from "../components/MostrarMas.jsx";
import { FILAS_POR_PAGINA, OPEN_STATUSES } from "../data/constants.js";
import { equiposTexto, num } from "../utils/parchado.js";
import { copyText } from "../utils/clipboard.js";

const colorRiesgo = (score) => (score > 70 ? "bg-fallo" : score > 30 ? "bg-curso" : "bg-bien");

const productosAbiertos = (equipo) =>
  [...new Set(equipo.vulnerabilities.filter((v) => OPEN_STATUSES.includes(v.status)).map((v) => v.product))].join(", ");

export const Equipos = ({
  equipos,
  filtros,
  cambiarFiltro,
  limpiarFiltros,
  isAnalyst,
  analistas,
  onAbrir,
  onParchar,
  avisar,
}) => {
  const [seleccion, setSeleccion] = useState(new Set());
  const [visibles, setVisibles] = useState(FILAS_POR_PAGINA);

  const seleccionados = equipos.filter((e) => seleccion.has(e.id));
  const objetivo = seleccionados.length > 0 ? seleccionados : equipos;
  const todos = equipos.length > 0 && seleccionados.length === equipos.length;

  const alternar = (id) => {
    const nueva = new Set(seleccion);
    if (!nueva.delete(id)) nueva.add(id);
    setSeleccion(nueva);
  };

  const copiar = async (valores, que) => {
    const ok = await copyText(valores.join("\n"));
    avisar(
      ok
        ? { message: `Copiado: ${num(valores.length)} ${que}`, type: "success" }
        : { message: "El navegador no permitió copiar", type: "error" }
    );
  };

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">{equiposTexto(equipos.length)}</h1>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Buscar equipo"
          placeholder="Equipo, IP o usuario"
          value={filtros.texto}
          onChange={(e) => cambiarFiltro({ texto: e.target.value })}
          className="campo w-full sm:w-64"
        />
        <input
          type="search"
          aria-label="Filtrar por producto o KB"
          placeholder="Producto o KB"
          value={filtros.producto}
          onChange={(e) => cambiarFiltro({ producto: e.target.value })}
          className="campo w-full sm:w-52"
        />
        <select
          aria-label="Riesgo"
          value={filtros.riesgoMinimo}
          onChange={(e) => cambiarFiltro({ riesgoMinimo: Number(e.target.value) })}
          className="campo"
        >
          <option value={0}>Cualquier riesgo</option>
          <option value={31}>Riesgo sobre 30</option>
          <option value={71}>Riesgo sobre 70</option>
        </select>
        {!isAnalyst && (
          <select
            aria-label="Analista"
            value={filtros.analista}
            onChange={(e) => cambiarFiltro({ analista: e.target.value })}
            className="campo"
          >
            <option value="">Todos los analistas</option>
            {analistas.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        )}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="casilla"
            checked={filtros.ocultarParchadosHoy}
            onChange={(e) => cambiarFiltro({ ocultarParchadosHoy: e.target.checked })}
          />
          Ocultar parchados hoy
        </label>
      </div>

      {equipos.length === 0 ? (
        <p className="mt-12 text-lg">
          Ningún equipo cumple estos filtros.{" "}
          <button onClick={limpiarFiltros} className="enlace">
            Quitar filtros
          </button>
        </p>
      ) : (
        <>
          <div className="sticky top-0 z-10 mt-4 flex flex-wrap items-center gap-3 bg-fondo py-2">
            <button
              onClick={() => onParchar(seleccionados.map((e) => e.id))}
              disabled={seleccionados.length === 0}
              className="boton-principal"
            >
              {seleccionados.length === 0
                ? "Selecciona equipos para ver sus parches"
                : `Ver parches de ${equiposTexto(seleccionados.length)}`}
            </button>
            <button onClick={() => copiar(objetivo.map((e) => e.name), "nombres")} className="boton-secundario">
              <Copy size={18} /> Copiar nombres
            </button>
            <button onClick={() => copiar(objetivo.map((e) => e.ip), "IP")} className="boton-secundario">
              <Copy size={18} /> Copiar IP
            </button>
          </div>

          <table className="mt-2 w-full text-left">
            <thead className="border-b-2 border-tinta text-tinta-suave">
              <tr>
                <th className="w-10 py-2 pl-1">
                  <input
                    type="checkbox"
                    className="casilla align-middle"
                    aria-label="Seleccionar todos"
                    checked={todos}
                    onChange={() => setSeleccion(todos ? new Set() : new Set(equipos.map((e) => e.id)))}
                  />
                </th>
                <th className="py-2 pr-4 font-medium">Equipo</th>
                <th className="hidden py-2 pr-4 font-medium md:table-cell">IP</th>
                <th className="hidden py-2 pr-4 font-medium lg:table-cell">Usuario</th>
                {!isAnalyst && <th className="hidden py-2 pr-4 font-medium sm:table-cell">Analista</th>}
                <th className="hidden py-2 pr-4 font-medium sm:table-cell">Vulnerable en</th>
                <th className="py-2 font-medium">Riesgo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {equipos.slice(0, visibles).map((e) => (
                <tr key={e.id} className={seleccion.has(e.id) ? "bg-petroleo-claro" : ""}>
                  <td className="py-2 pl-1">
                    <input
                      type="checkbox"
                      className="casilla align-middle"
                      aria-label={`Seleccionar ${e.name}`}
                      checked={seleccion.has(e.id)}
                      onChange={() => alternar(e.id)}
                    />
                  </td>
                  <td className="py-2 pr-4">
                    <button onClick={() => onAbrir(e.id)} className="enlace">
                      {e.name}
                    </button>
                    <p className="text-sm text-tinta-suave">{e.os}</p>
                  </td>
                  <td className="hidden py-2 pr-4 md:table-cell">{e.ip}</td>
                  <td className="hidden py-2 pr-4 lg:table-cell">{e.user}</td>
                  {!isAnalyst && <td className="hidden py-2 pr-4 sm:table-cell">{e.analyst}</td>}
                  <td className="hidden max-w-md py-2 pr-4 sm:table-cell">{productosAbiertos(e) || "Nada abierto"}</td>
                  <td className="py-2">
                    <span className="flex items-center gap-2">
                      <span className="w-8 font-semibold">{e.riskScore}</span>
                      <span className="h-2 w-16 bg-pendiente">
                        <span
                          className={`block h-full ${colorRiesgo(e.riskScore)}`}
                          style={{ width: `${e.riskScore}%` }}
                        />
                      </span>
                    </span>
                  </td>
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
      )}
    </>
  );
};
