import { useMemo, useState } from "react";
import { ArrowLeft, Copy, Loader2 } from "lucide-react";
import { Gravedad } from "../components/Gravedad.jsx";
import { OpcionesCopia } from "../components/OpcionesCopia.jsx";
import { PanelResultados } from "../components/PanelResultados.jsx";
import { TablaEquipos } from "../components/TablaEquipos.jsx";
import { ETAPAS, PATCH_STATE } from "../data/constants.js";
import {
  agruparLotes,
  combinarResultados,
  equiposTexto,
  interpretarResultados,
  num,
  porAntiguedad,
} from "../utils/parchado.js";

const VACIO = {
  [PATCH_STATE.PENDING]: "No quedan equipos pendientes en este producto.",
  [PATCH_STATE.IN_PROGRESS]: "Al copiar equipos pendientes, quedan aquí hasta que pegues su resultado.",
  [PATCH_STATE.ERROR]: "Ningún equipo tiene errores registrados.",
  [PATCH_STATE.PATCHED]: "Aquí verás los equipos que respondan bien hoy.",
};

const BORRADOR_VACIO = { textoBien: "", textoError: "", motivo: "", resto: "", fecha: "", marcas: {} };

export const DetalleProducto = ({
  producto,
  soloLectura,
  borrador = BORRADOR_VACIO,
  setBorrador,
  preferencias,
  onPreferencias,
  ocupado,
  onPonerEnCurso,
  onSoloCopiar,
  onCopiarTexto,
  onDevolver,
  onGuardar,
  onVolver,
}) => {
  const { conteo, equipos } = producto;
  const [etapaElegida, setEtapa] = useState(() =>
    conteo[PATCH_STATE.IN_PROGRESS] > 0
      ? PATCH_STATE.IN_PROGRESS
      : ETAPAS.find((e) => conteo[e.estado] > 0).estado
  );
  // Al copiar los últimos pendientes desde la lista de productos, se muestra dónde quedaron.
  const etapa =
    etapaElegida === PATCH_STATE.PENDING && conteo[PATCH_STATE.PENDING] === 0 && conteo[PATCH_STATE.IN_PROGRESS] > 0
      ? PATCH_STATE.IN_PROGRESS
      : etapaElegida;
  const [seleccion, setSeleccion] = useState(new Set());
  const [busqueda, setBusqueda] = useState("");
  const [lote, setLote] = useState("");

  const cambiarBorrador = (cambio) => setBorrador((prev) => ({ ...BORRADOR_VACIO, ...prev, ...cambio }));

  const enEtapaCurso = etapa === PATCH_STATE.IN_PROGRESS;
  const poneEnCurso = !soloLectura && [PATCH_STATE.PENDING, PATCH_STATE.ERROR].includes(etapa);

  const enCurso = useMemo(() => equipos.filter((e) => e.estado === PATCH_STATE.IN_PROGRESS), [equipos]);
  const lotes = useMemo(() => agruparLotes(enCurso), [enCurso]);
  // Un lote ya guardado por completo deja de existir.
  const loteActivo = lotes.some((l) => l.id === lote) ? lote : "";
  const resto = borrador.resto === "todos" || lotes.some((l) => l.id === borrador.resto) ? borrador.resto : "";

  const leido = useMemo(
    () => interpretarResultados({ textoBien: borrador.textoBien, textoError: borrador.textoError, equipos }),
    [borrador.textoBien, borrador.textoError, equipos]
  );
  const resultados = useMemo(
    () => combinarResultados({ leido, marcas: borrador.marcas, motivo: borrador.motivo, resto, enCurso }),
    [leido, borrador.marcas, borrador.motivo, resto, enCurso]
  );
  const sinResultado = enCurso.filter((e) => !resultados.has(e.id)).length;

  const termino = busqueda.trim().toLowerCase();
  const lista = useMemo(
    () =>
      equipos
        .filter(
          (e) =>
            e.estado === etapa &&
            (!enEtapaCurso || !loteActivo || e.tomadoEn === loteActivo) &&
            [e.name, e.ip, e.user, e.os].some((t) => (t || "").toLowerCase().includes(termino))
        )
        .sort(porAntiguedad),
    [equipos, etapa, enEtapaCurso, loteActivo, termino]
  );
  const seleccionados = lista.filter((e) => seleccion.has(e.id));
  const { tamanoLote } = preferencias;
  const usaLote = seleccionados.length === 0 && tamanoLote > 0 && poneEnCurso;
  const objetivo = seleccionados.length > 0 ? seleccionados : usaLote ? lista.slice(0, tamanoLote) : lista;

  const irAEtapa = (nueva) => {
    setEtapa(nueva);
    setSeleccion(new Set());
    setBusqueda("");
    setLote("");
  };

  const copiar = async () => {
    if (!poneEnCurso) {
      onSoloCopiar(objetivo);
      return;
    }
    // Con lotes se sigue en la misma etapa, para copiar el siguiente con otro clic.
    if ((await onPonerEnCurso(objetivo)) && objetivo.length === lista.length) irAEtapa(PATCH_STATE.IN_PROGRESS);
    else setSeleccion(new Set());
  };

  const guardar = async () => {
    const exitosos = [];
    const errores = [];
    resultados.forEach((r, id) => {
      if (r.ok) exitosos.push(id);
      else errores.push({ equipoId: id, mensaje: r.mensaje.trim() });
    });
    if (!(await onGuardar({ exitosos, errores, fechaParchado: borrador.fecha || null }))) return;
    setBorrador(() => BORRADOR_VACIO);
    if (sinResultado > 0) irAEtapa(PATCH_STATE.IN_PROGRESS);
    else irAEtapa(errores.length > 0 ? PATCH_STATE.ERROR : PATCH_STATE.PATCHED);
  };

  return (
    <>
      <section aria-label={producto.nombre} className="panel flex min-h-[32rem] min-w-0 flex-col lg:min-h-0">
        <div className="px-4 pt-3">
          <button onClick={onVolver} className="enlace mb-2 inline-flex items-center gap-1 lg:hidden">
            <ArrowLeft size={16} /> Productos
          </button>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <h2 className="text-2xl font-bold">{producto.nombre}</h2>
            <span className="text-[15px] text-tinta-suave">{producto.kbs.join(", ")}</span>
            <span className="text-[15px]">
              <Gravedad severity={producto.severity} conTexto />
            </span>
          </div>
        </div>

        <div role="tablist" aria-label="Etapas" className="mt-3 flex overflow-x-auto border-b border-linea px-2">
          {ETAPAS.map(({ estado, label, color }) => (
            <button
              key={estado}
              role="tab"
              aria-selected={etapa === estado}
              onClick={() => irAEtapa(estado)}
              className={`-mb-px flex shrink-0 items-center gap-2 border-b-[3px] px-3 py-2 ${
                etapa === estado ? "border-tinta" : "border-transparent text-tinta-suave hover:text-tinta"
              }`}
            >
              <span className={`h-2.5 w-2.5 rounded-sm ${color}`} />
              {label}
              <strong className="text-tinta">{num(conteo[estado])}</strong>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-linea bg-fondo px-4 py-3">
          <button onClick={copiar} disabled={ocupado || objetivo.length === 0} className="boton-principal">
            {ocupado ? <Loader2 size={18} className="animate-spin" /> : <Copy size={18} />}
            {usaLote ? "Copiar los siguientes" : "Copiar"} {usaLote ? num(objetivo.length) : equiposTexto(objetivo.length)}
          </button>
          <OpcionesCopia {...preferencias} conLotes={poneEnCurso} onCambiar={onPreferencias} />
          {enEtapaCurso && !soloLectura && seleccionados.length > 0 && (
            <button onClick={() => onDevolver(seleccionados)} disabled={ocupado} className="boton-secundario">
              Volver a pendientes
            </button>
          )}
          {enEtapaCurso && lotes.length > 1 && (
            <select aria-label="Lote" value={loteActivo} onChange={(e) => setLote(e.target.value)} className="campo py-1.5">
              <option value="">Todos los lotes</option>
              {lotes.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.nombre} ({num(l.cantidad)})
                </option>
              ))}
            </select>
          )}
          <input
            type="search"
            aria-label="Buscar equipo"
            placeholder="Equipo, IP, usuario o sistema"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="campo min-w-0 flex-1 basis-40 py-1.5"
          />
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          {lista.length === 0 ? (
            <p className="px-4 py-10">
              {termino ? `Ningún equipo coincide con “${busqueda.trim()}”.` : VACIO[etapa]}
            </p>
          ) : (
            <TablaEquipos
              key={etapa}
              equipos={lista}
              seleccion={seleccion}
              onSeleccionar={setSeleccion}
              mostrarAnalista={soloLectura}
              resultados={resultados}
              onMarcar={
                enEtapaCurso && !soloLectura
                  ? (id, marca) => cambiarBorrador({ marcas: { ...borrador.marcas, [id]: marca } })
                  : null
              }
            />
          )}
        </div>
      </section>

      {!soloLectura && (
        <div className="panel flex min-h-0 flex-col [&>section]:flex-1">
          <PanelResultados
            borrador={{ ...borrador, resto }}
            onCambiar={cambiarBorrador}
            leido={leido}
            resultados={resultados}
            lotes={lotes}
            sinResultado={sinResultado}
            ocupado={ocupado}
            onGuardar={guardar}
            onCopiarTexto={onCopiarTexto}
          />
        </div>
      )}
    </>
  );
};
