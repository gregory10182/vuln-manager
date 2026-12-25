import { useMemo, useState } from "react";
import { ArrowLeft, Copy, Loader2 } from "lucide-react";
import { Etapas } from "../components/Etapas.jsx";
import { ListaEquipos } from "../components/ListaEquipos.jsx";
import { RegistrarResultados } from "../components/RegistrarResultados.jsx";
import { ETAPAS, PATCH_STATE, SEVERITY_LABEL } from "../data/constants.js";
import { combinarResultados, equiposTexto, interpretarResultados, num } from "../utils/parchado.js";
import { copyText } from "../utils/clipboard.js";
import api from "../data/api.js";

const VACIO = {
  [PATCH_STATE.PENDING]: "Ya no quedan equipos por tomar en este producto.",
  [PATCH_STATE.IN_PROGRESS]: "Toma equipos en “Por tomar” para empezar a parchar.",
  [PATCH_STATE.ERROR]: "Ningún equipo tiene errores registrados.",
  [PATCH_STATE.PATCHED]: "Los equipos que guardes como bien aparecerán aquí.",
};

const BORRADOR_VACIO = { textoBien: "", textoError: "", motivo: "", restoBien: false, fecha: "", marcas: {} };

export const Producto = ({
  producto,
  analistaId,
  soloLectura,
  borrador = BORRADOR_VACIO,
  setBorrador,
  onRecargar,
  avisar,
  onVolver,
}) => {
  const { conteo, equipos } = producto;
  const [etapa, setEtapa] = useState(() =>
    conteo[PATCH_STATE.IN_PROGRESS] > 0
      ? PATCH_STATE.IN_PROGRESS
      : ETAPAS.find((e) => conteo[e.estado] > 0).estado
  );
  const [seleccion, setSeleccion] = useState(new Set());
  const [busqueda, setBusqueda] = useState("");
  const [soloSinResultado, setSoloSinResultado] = useState(false);
  const [registrando, setRegistrando] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  const cambiarBorrador = (cambio) => setBorrador((prev) => ({ ...BORRADOR_VACIO, ...prev, ...cambio }));

  const enEtapaCurso = etapa === PATCH_STATE.IN_PROGRESS;
  const sePuedeTomar = !soloLectura && [PATCH_STATE.PENDING, PATCH_STATE.ERROR].includes(etapa);
  const muestraRegistro = !soloLectura && (registrando || (enEtapaCurso && conteo[etapa] > 0));

  const enCurso = useMemo(() => equipos.filter((e) => e.estado === PATCH_STATE.IN_PROGRESS), [equipos]);
  const leido = useMemo(
    () =>
      interpretarResultados({ textoBien: borrador.textoBien, textoError: borrador.textoError, equipos }),
    [borrador.textoBien, borrador.textoError, equipos]
  );
  const resultados = useMemo(
    () =>
      combinarResultados({
        leido,
        marcas: borrador.marcas,
        motivo: borrador.motivo,
        restoBien: borrador.restoBien,
        enCurso,
      }),
    [leido, borrador.marcas, borrador.motivo, borrador.restoBien, enCurso]
  );
  const sinResultado = enCurso.filter((e) => !resultados.has(e.id));

  const termino = busqueda.trim().toLowerCase();
  const lista = (enEtapaCurso && soloSinResultado ? sinResultado : equipos.filter((e) => e.estado === etapa)).filter(
    (e) => [e.name, e.ip, e.user].some((t) => (t || "").toLowerCase().includes(termino))
  );
  const seleccionados = lista.filter((e) => seleccion.has(e.id));
  // Sin selección, las acciones usan toda la lista que se ve (incluidas las filas sin mostrar).
  const objetivo = seleccionados.length > 0 ? seleccionados : lista;

  const irAEtapa = (nueva) => {
    setEtapa(nueva);
    setSeleccion(new Set());
    setBusqueda("");
    setSoloSinResultado(false);
    setRegistrando(false);
  };

  const copiar = async (valores, que) => {
    const ok = await copyText(valores.join("\n"));
    avisar(
      ok
        ? { message: `Copiado: ${num(valores.length)} ${que}`, type: "success" }
        : { message: "El navegador no permitió copiar", type: "error" }
    );
  };

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true);
    try {
      await accion();
      const recargado = await onRecargar();
      avisar(
        recargado
          ? { message: mensaje, type: "success" }
          : { message: `${mensaje}, pero no se pudo recargar la lista`, type: "error" }
      );
      return true;
    } catch (err) {
      avisar({
        message: err.response?.data?.message || "Sin conexión con el servidor. No se guardó nada.",
        type: "error",
      });
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const base = { producto: producto.nombre, analistaId };

  const tomar = async () => {
    // Se copia antes de llamar a la API: el navegador solo lo permite justo tras el clic.
    const copiado = await copyText(objetivo.map((e) => e.name).join("\n"));
    const ok = await ejecutar(
      () => api.tomarEquipos({ ...base, equipoIds: objetivo.map((e) => e.id) }),
      copiado
        ? `Tomaste ${equiposTexto(objetivo.length)}. Los nombres están copiados.`
        : `Tomaste ${equiposTexto(objetivo.length)}. Usa Copiar nombres para llevarte la lista.`
    );
    if (ok) irAEtapa(PATCH_STATE.IN_PROGRESS);
  };

  const devolver = async () => {
    const ids = seleccionados.map((e) => e.id);
    const ok = await ejecutar(
      () => api.devolverEquipos({ ...base, equipoIds: ids }),
      `Devolviste ${equiposTexto(ids.length)}`
    );
    if (!ok) return;
    const marcas = { ...borrador.marcas };
    ids.forEach((id) => delete marcas[id]);
    cambiarBorrador({ marcas });
    setSeleccion(new Set());
  };

  const guardar = async () => {
    const exitosos = [];
    const errores = [];
    resultados.forEach((r, id) => {
      if (r.ok) exitosos.push(id);
      else errores.push({ equipoId: id, mensaje: r.mensaje.trim() });
    });
    const ok = await ejecutar(
      () => api.registrarResultados({ ...base, exitosos, errores, fechaParchado: borrador.fecha || null }),
      `Guardaste ${num(exitosos.length)} bien y ${num(errores.length)} con error`
    );
    if (!ok) return;
    setBorrador(() => BORRADOR_VACIO);
    if (sinResultado.length === 0) irAEtapa(errores.length > 0 ? PATCH_STATE.ERROR : PATCH_STATE.PATCHED);
    else irAEtapa(PATCH_STATE.IN_PROGRESS);
  };

  const gravedad = SEVERITY_LABEL[producto.severity];

  return (
    <>
      <button onClick={onVolver} className="inline-flex items-center gap-2 font-semibold text-petroleo hover:underline">
        <ArrowLeft size={18} /> Hoy
      </button>
      <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{producto.nombre}</h1>
      <p className="mt-1 text-lg text-tinta-suave">
        {producto.kbs.length > 0 && `${producto.kbs.join(", ")}. `}
        {gravedad && `Gravedad ${gravedad.toLowerCase()}. `}
        Hasta {producto.diasAbierto} días abierta.
      </p>

      <div className="mt-6">
        <Etapas conteo={conteo} etapa={etapa} onElegir={irAEtapa} />
      </div>

      {muestraRegistro && (
        <div className="mt-10">
          <RegistrarResultados
            borrador={borrador}
            onCambiar={cambiarBorrador}
            leido={leido}
            resultados={resultados}
            enCursoSinResultado={sinResultado.length}
            hayEnCurso={enCurso.length > 0}
            ocupado={ocupado}
            onGuardar={guardar}
            onCopiar={copiar}
          />
        </div>
      )}

      {conteo[etapa] === 0 ? (
        !registrando && (
          <div className="mt-12 text-lg">
            <p>{VACIO[etapa]}</p>
          </div>
        )
      ) : (
        <section className="mt-10" aria-label="Equipos">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            {sePuedeTomar && (
              <button onClick={tomar} disabled={ocupado || objetivo.length === 0} className="boton-principal">
                {ocupado && <Loader2 size={18} className="animate-spin" />}
                Tomar {equiposTexto(objetivo.length)} y copiar nombres
              </button>
            )}
            {sePuedeTomar && !registrando && (
              <button onClick={() => setRegistrando(true)} className="boton-secundario">
                Ya los parché, pegar resultados
              </button>
            )}
            {enEtapaCurso && !soloLectura && seleccionados.length > 0 && (
              <button onClick={devolver} disabled={ocupado} className="boton-secundario">
                Devolver {equiposTexto(seleccionados.length)}
              </button>
            )}
            <button
              onClick={() => copiar(objetivo.map((e) => e.name), "nombres")}
              disabled={objetivo.length === 0}
              className="boton-secundario"
            >
              <Copy size={18} /> Copiar nombres
            </button>
            <button
              onClick={() => copiar(objetivo.map((e) => e.ip), "IP")}
              disabled={objetivo.length === 0}
              className="boton-secundario"
            >
              <Copy size={18} /> Copiar IP
            </button>
            <input
              type="search"
              aria-label="Buscar equipo"
              placeholder="Buscar equipo, IP o usuario"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="campo w-full sm:ml-auto sm:w-64"
            />
            {enEtapaCurso && !soloLectura && (
              <label className="flex w-full items-center gap-3">
                <input
                  type="checkbox"
                  className="casilla"
                  checked={soloSinResultado}
                  onChange={(e) => setSoloSinResultado(e.target.checked)}
                />
                Ver solo los {num(sinResultado.length)} sin resultado
              </label>
            )}
          </div>

          {lista.length === 0 ? (
            <p className="py-8 text-lg">
              {termino ? `Ningún equipo coincide con “${busqueda.trim()}”.` : "Todos los equipos en curso tienen resultado."}
            </p>
          ) : (
            <ListaEquipos
              key={etapa}
              equipos={lista}
              seleccion={seleccion}
              onSeleccionar={soloLectura || etapa === PATCH_STATE.PATCHED ? null : setSeleccion}
              mostrarAnalista={soloLectura}
              resultados={resultados}
              onMarcar={
                enEtapaCurso && !soloLectura
                  ? (id, marca) => cambiarBorrador({ marcas: { ...borrador.marcas, [id]: marca } })
                  : null
              }
            />
          )}
        </section>
      )}
    </>
  );
};
