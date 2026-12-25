import { useState } from "react";
import { ArrowLeft, Check, ClipboardList, Copy, Loader2, Undo2, X } from "lucide-react";
import { StatusBadge } from "./StatusBadge.jsx";
import { PasteResults } from "./PasteResults.jsx";
import { MOTIVOS_ERROR, PATCH_STATE } from "../data/constants.js";
import { formatDia, hoyLocal } from "../utils/parchado.js";

const PESTANAS = [
  { estado: PATCH_STATE.PENDING, label: "Por tomar", vacio: "No quedan equipos por tomar." },
  { estado: PATCH_STATE.IN_PROGRESS, label: "En curso", vacio: "No tienes equipos en curso de este producto." },
  { estado: PATCH_STATE.ERROR, label: "Con error", vacio: "Ningún equipo con error." },
  { estado: PATCH_STATE.PATCHED, label: "Parchados hoy", vacio: "Aún no hay equipos parchados hoy." },
];

// Con miles de equipos, dibujar todas las filas congela la página. Las acciones usan la lista completa.
const FILAS_POR_PAGINA = 100;

const plural = (n) => `${n} equipo${n === 1 ? "" : "s"}`;

const botonSecundario =
  "px-3 py-2 text-sm flex items-center gap-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed";
const botonPrimario =
  "px-4 py-2 text-sm font-medium flex items-center gap-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed";

const Nota = ({ equipo }) => {
  if (equipo.error) {
    return <span className="text-red-700">Último error: {equipo.errorDescription}</span>;
  }
  if (equipo.lastPatched) {
    return equipo.estado === PATCH_STATE.PATCHED ? (
      <span className="text-gray-500">Se confirma con la próxima actualización de datos</span>
    ) : (
      <span className="text-orange-700">
        Parchado el {formatDia(equipo.lastPatched)}, sigue vulnerable
      </span>
    );
  }
  return null;
};

export const ProductDetail = ({
  producto,
  marcas,
  setMarcas,
  soloLectura,
  ocupado,
  onCopy,
  onTomar,
  onDevolver,
  onGuardar,
  onBack,
}) => {
  const { conteo } = producto;
  const [pestana, setPestana] = useState(() =>
    conteo[PATCH_STATE.IN_PROGRESS] > 0
      ? PATCH_STATE.IN_PROGRESS
      : PESTANAS.find((p) => conteo[p.estado] > 0).estado
  );
  const [seleccion, setSeleccion] = useState(new Set());
  const [pegando, setPegando] = useState(false);
  const [fecha, setFecha] = useState("");
  const [filasVisibles, setFilasVisibles] = useState(FILAS_POR_PAGINA);

  const equipos = producto.equipos.filter((e) => e.estado === pestana);
  const seleccionados = equipos.filter((e) => seleccion.has(e.id));
  // Sin selección, las acciones aplican a toda la lista.
  const objetivo = seleccionados.length > 0 ? seleccionados : equipos;
  const enCurso = pestana === PATCH_STATE.IN_PROGRESS;
  const sePuedeTomar = [PATCH_STATE.PENDING, PATCH_STATE.ERROR].includes(pestana);
  const conCasillas = !soloLectura && (sePuedeTomar || enCurso);
  const conResultado = !soloLectura && enCurso;

  const cambiarPestana = (estado) => {
    setPestana(estado);
    setSeleccion(new Set());
    setPegando(false);
    setFilasVisibles(FILAS_POR_PAGINA);
  };

  const alternar = (id) => {
    const next = new Set(seleccion);
    if (!next.delete(id)) next.add(id);
    setSeleccion(next);
  };

  const marcar = (ids, marca) =>
    setMarcas((prev) => ({ ...prev, ...Object.fromEntries(ids.map((id) => [id, marca])) }));

  const bien = equipos.filter((e) => marcas[e.id]?.ok === true);
  const conError = equipos.filter((e) => marcas[e.id]?.ok === false);
  const sinMarcar = equipos.filter((e) => !marcas[e.id]);
  const sinMotivo = conError.filter((e) => !marcas[e.id].mensaje.trim());

  const tomar = async () => {
    if (await onTomar(objetivo)) cambiarPestana(PATCH_STATE.IN_PROGRESS);
  };

  const devolver = async () => {
    if (await onDevolver(seleccionados)) setSeleccion(new Set());
  };

  const guardar = async () => {
    const guardado = await onGuardar({
      exitosos: bien.map((e) => e.id),
      errores: conError.map((e) => ({ equipoId: e.id, mensaje: marcas[e.id].mensaje.trim() })),
      fechaParchado: fecha || null,
    });
    if (!guardado) return;
    setFecha("");
    setSeleccion(new Set());
    if (sinMarcar.length === 0) {
      cambiarPestana(conError.length > 0 ? PATCH_STATE.ERROR : PATCH_STATE.PATCHED);
    }
  };

  const guardarPegados = async (resultados) => {
    if (!(await onGuardar(resultados))) return;
    cambiarPestana(resultados.errores.length > 0 ? PATCH_STATE.ERROR : PATCH_STATE.PATCHED);
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="p-4 border-b border-gray-200">
        <button
          onClick={onBack}
          className="lg:hidden mb-3 text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
        >
          <ArrowLeft size={16} /> Productos
        </button>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-lg font-semibold text-gray-900">{producto.nombre}</h2>
          <StatusBadge status={producto.severity} />
          <span className="text-sm text-gray-500">
            {producto.kbs.length > 0 && `${producto.kbs.join(", ")} · `}
            {producto.diasAbierto} días abierta en el equipo más antiguo
          </span>
          {!soloLectura && (
            <button
              onClick={() => setPegando(!pegando)}
              aria-expanded={pegando}
              className={`${botonSecundario} sm:ml-auto`}
            >
              <ClipboardList size={16} /> Pegar resultados
            </button>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Estado de los equipos" className="flex overflow-x-auto border-b border-gray-200 px-2 shrink-0">
        {PESTANAS.map(({ estado, label }) => (
          <button
            key={estado}
            role="tab"
            aria-selected={pestana === estado}
            onClick={() => cambiarPestana(estado)}
            className={`px-3 py-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px ${
              pestana === estado
                ? "border-blue-600 text-blue-700"
                : "border-transparent text-gray-600 hover:text-gray-900"
            }`}
          >
            {label}
            <span
              className={`ml-2 px-2 py-0.5 rounded-full text-xs ${
                pestana === estado ? "bg-blue-100" : "bg-gray-100"
              }`}
            >
              {conteo[estado]}
            </span>
          </button>
        ))}
      </div>

      {pegando ? (
        <PasteResults
          equipos={producto.equipos}
          ocupado={ocupado}
          onGuardar={guardarPegados}
          onCopy={onCopy}
          onClose={() => setPegando(false)}
        />
      ) : equipos.length === 0 ? (
        <p className="p-12 text-center text-gray-500 text-sm">
          {PESTANAS.find((p) => p.estado === pestana).vacio}
        </p>
      ) : (
        <>
          <div className="p-4 border-b border-gray-100">
            <div className="flex flex-wrap gap-2">
              {sePuedeTomar && !soloLectura && (
                <button onClick={tomar} disabled={ocupado} className={botonPrimario}>
                  {ocupado ? <Loader2 size={16} className="animate-spin" /> : <Copy size={16} />}
                  Tomar {plural(objetivo.length)} y copiar nombres
                </button>
              )}
              {conResultado && sinMarcar.length > 0 && (
                <button
                  onClick={() => marcar(sinMarcar.map((e) => e.id), { ok: true, mensaje: "" })}
                  className={botonSecundario}
                >
                  <Check size={16} /> Marcar el resto ({sinMarcar.length}) como bien
                </button>
              )}
              <button onClick={() => onCopy(objetivo.map((e) => e.name), "nombres")} className={botonSecundario}>
                Copiar nombres
              </button>
              <button onClick={() => onCopy(objetivo.map((e) => e.ip), "IP")} className={botonSecundario}>
                Copiar IP
              </button>
              {conResultado && seleccionados.length > 0 && (
                <button onClick={devolver} disabled={ocupado} className={botonSecundario}>
                  <Undo2 size={16} /> Devolver {seleccionados.length}
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-500 font-medium sticky top-0 z-10">
                <tr>
                  {conCasillas && (
                    <th className="pl-4 py-2 w-8">
                      <input
                        type="checkbox"
                        aria-label="Seleccionar todos"
                        checked={seleccionados.length === equipos.length}
                        onChange={() =>
                          setSeleccion(
                            seleccionados.length === equipos.length
                              ? new Set()
                              : new Set(equipos.map((e) => e.id))
                          )
                        }
                      />
                    </th>
                  )}
                  <th className="px-4 py-2">Equipo</th>
                  <th className="px-4 py-2 hidden md:table-cell">IP</th>
                  {soloLectura && <th className="px-4 py-2">Analista</th>}
                  <th className="px-4 py-2 hidden sm:table-cell">Abierta</th>
                  {conResultado && <th className="px-4 py-2">Resultado</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {equipos.slice(0, filasVisibles).map((e) => {
                  const marca = marcas[e.id];
                  return (
                    <tr key={e.id} className="align-top hover:bg-gray-50">
                      {conCasillas && (
                        <td className="pl-4 py-3">
                          <input
                            type="checkbox"
                            aria-label={`Seleccionar ${e.name}`}
                            checked={seleccion.has(e.id)}
                            onChange={() => alternar(e.id)}
                          />
                        </td>
                      )}
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{e.name}</div>
                        <div className="text-xs text-gray-500">
                          {e.os} · {e.user}
                        </div>
                        <div className="text-xs mt-0.5">
                          <Nota equipo={e} />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-gray-600 hidden md:table-cell">{e.ip}</td>
                      {soloLectura && <td className="px-4 py-3 text-gray-700">{e.analyst}</td>}
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap hidden sm:table-cell">
                        {e.diasAbierto} días
                      </td>
                      {conResultado && (
                        <td className="px-4 py-3 w-64">
                          <div className="flex gap-1">
                            <button
                              aria-pressed={marca?.ok === true}
                              onClick={() => marcar([e.id], { ok: true, mensaje: "" })}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 ${
                                marca?.ok === true
                                  ? "bg-green-600 border-green-600 text-white"
                                  : "bg-white border-gray-300 text-gray-700 hover:bg-green-50"
                              }`}
                            >
                              <Check size={14} /> Bien
                            </button>
                            <button
                              aria-pressed={marca?.ok === false}
                              onClick={() =>
                                marca?.ok !== false && marcar([e.id], { ok: false, mensaje: "" })
                              }
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1 ${
                                marca?.ok === false
                                  ? "bg-red-600 border-red-600 text-white"
                                  : "bg-white border-gray-300 text-gray-700 hover:bg-red-50"
                              }`}
                            >
                              <X size={14} /> Error
                            </button>
                          </div>
                          {marca?.ok === false && (
                            <input
                              list="motivos-error"
                              aria-label={`Motivo del error en ${e.name}`}
                              placeholder="Motivo del error"
                              value={marca.mensaje}
                              onChange={(ev) => marcar([e.id], { ok: false, mensaje: ev.target.value })}
                              className="mt-2 w-full p-1.5 border border-gray-300 rounded text-xs"
                            />
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {equipos.length > filasVisibles && (
              <div className="p-4 text-center text-sm text-gray-600">
                Mostrando {filasVisibles} de {equipos.length}. Los botones de arriba usan la lista completa.
                <button
                  onClick={() => setFilasVisibles(filasVisibles + FILAS_POR_PAGINA)}
                  className="ml-2 font-medium text-blue-700 hover:underline"
                >
                  Mostrar más
                </button>
              </div>
            )}
          </div>

          {conResultado && (
            <div className="border-t border-gray-200 bg-gray-50 p-4 flex flex-wrap items-center gap-x-4 gap-y-3 shrink-0">
              <p className="text-sm text-gray-700" role="status">
                <strong className="text-green-700">{bien.length} bien</strong> ·{" "}
                <strong className="text-red-700">{conError.length} con error</strong> · {sinMarcar.length} sin marcar
                {sinMotivo.length > 0 && (
                  <span className="block text-xs text-red-700">
                    Falta el motivo en {plural(sinMotivo.length)}
                  </span>
                )}
              </p>
              <label className="sm:ml-auto text-sm text-gray-600 flex items-center gap-2">
                Fecha de parchado
                <input
                  type="date"
                  max={hoyLocal()}
                  value={fecha || hoyLocal()}
                  onChange={(e) => setFecha(e.target.value === hoyLocal() ? "" : e.target.value)}
                  className="p-1.5 border border-gray-300 rounded-lg bg-white"
                />
              </label>
              <button
                onClick={guardar}
                disabled={ocupado || bien.length + conError.length === 0 || sinMotivo.length > 0}
                className={botonPrimario}
              >
                {ocupado && <Loader2 size={16} className="animate-spin" />}
                Guardar resultados
              </button>
            </div>
          )}
        </>
      )}

      <datalist id="motivos-error">
        {MOTIVOS_ERROR.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
    </div>
  );
};
