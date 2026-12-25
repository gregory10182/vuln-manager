import { useEffect, useMemo, useState } from "react";
import { ColaProductos } from "../components/ColaProductos.jsx";
import { Resumen } from "../components/Resumen.jsx";
import { DetalleProducto } from "./detalleProducto.jsx";
import { FORMATOS_COPIA, PATCH_STATE, SEVERITY_LABEL } from "../data/constants.js";
import { usePreferencias } from "../hooks/usePreferencias.js";
import { actividadPorDia, contarEstados, equiposTexto, num, porAntiguedad } from "../utils/parchado.js";
import { copyText } from "../utils/clipboard.js";
import api from "../data/api.js";

const faltantesPorGravedad = (productos) => {
  const totales = Object.fromEntries(Object.keys(SEVERITY_LABEL).map((s) => [s, 0]));
  productos.forEach((p) => {
    if (p.severity in totales) totales[p.severity] += p.conteo.total - p.conteo[PATCH_STATE.PATCHED];
  });
  return totales;
};

export const Mesa = ({
  productos,
  atrasadas,
  currentUser,
  isAnalyst,
  analistas,
  analista,
  onAnalista,
  updatedAt,
  onRecargar,
  avisar,
  elegido,
  onElegir,
  borradores,
  setBorradores,
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [historial, setHistorial] = useState(null);
  const [preferencias, cambiarPreferencias] = usePreferencias();

  const analistaId = currentUser.id;

  // Se vuelve a leer con cada actualización de los equipos.
  useEffect(() => {
    const controller = new AbortController();
    api
      .getHistorial(analistaId, controller.signal)
      .then(setHistorial)
      .catch(() => !controller.signal.aborted && setHistorial((prev) => prev || []));
    return () => controller.abort();
  }, [analistaId, updatedAt]);

  const actividad = useMemo(
    () => historial && actividadPorDia(historial.filter((h) => !analista || h.analista === analista)),
    [historial, analista]
  );
  const conteo = useMemo(() => contarEstados(productos.flatMap((p) => p.equipos)), [productos]);
  const porGravedad = useMemo(() => faltantesPorGravedad(productos), [productos]);

  const termino = busqueda.trim().toLowerCase();
  const visibles = productos.filter((p) => [p.nombre, ...p.kbs].some((t) => t.toLowerCase().includes(termino)));
  // En pantallas grandes siempre hay un producto abierto; en el celular se entra desde la lista.
  const producto = productos.find((p) => p.nombre === elegido) || visibles[0];
  const abierto = Boolean(producto) && producto.nombre === elegido;

  const formato = FORMATOS_COPIA.find((f) => f.id === preferencias.formato);
  const comoTexto = (equipos) => equipos.map(formato.valor).join("\n");

  const ejecutar = async (accion, aviso) => {
    setOcupado(true);
    try {
      await accion();
      const recargado = await onRecargar();
      avisar(
        recargado
          ? { type: "success", ...aviso }
          : { message: `${aviso.message} No se pudo recargar la lista.`, type: "error" }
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

  const devolver = (nombre, equipos) =>
    ejecutar(
      () => api.devolverEquipos({ producto: nombre, analistaId, equipoIds: equipos.map((e) => e.id) }),
      { message: `${equiposTexto(equipos.length)} fuera de curso.` }
    );

  const ponerEnCurso = async (nombre, equipos) => {
    // Se copia antes de llamar a la API: el navegador solo lo permite justo tras el clic.
    const copiado = await copyText(comoTexto(equipos));
    if (!copiado) {
      avisar({ message: "El navegador no permitió copiar. Los equipos siguen pendientes.", type: "error" });
      return false;
    }
    return ejecutar(
      () => api.tomarEquipos({ producto: nombre, analistaId, equipoIds: equipos.map((e) => e.id) }),
      {
        message: `${equiposTexto(equipos.length)} de ${nombre} en el portapapeles y en curso.`,
        accion: { label: "Deshacer", onClick: () => devolver(nombre, equipos) },
      }
    );
  };

  const copiarTexto = async (texto, cantidad) => {
    const ok = await copyText(texto);
    avisar(
      ok
        ? { message: `${num(cantidad)} en el portapapeles.`, type: "success" }
        : { message: "El navegador no permitió copiar.", type: "error" }
    );
  };

  const copiarDesdeCola = async (p) => {
    const pendientes = p.equipos.filter((e) => e.estado === PATCH_STATE.PENDING).sort(porAntiguedad);
    const { tamanoLote } = preferencias;
    if (await ponerEnCurso(p.nombre, tamanoLote ? pendientes.slice(0, tamanoLote) : pendientes)) onElegir(p.nombre);
  };

  const guardar = (nombre, resultados) =>
    ejecutar(() => api.registrarResultados({ producto: nombre, analistaId, ...resultados }), {
      message: `${num(resultados.exitosos.length)} bien y ${num(resultados.errores.length)} con error guardados.`,
    });

  const [actualizando, setActualizando] = useState(false);
  const actualizar = async () => {
    setActualizando(true);
    const ok = await onRecargar();
    setActualizando(false);
    avisar(
      ok
        ? { message: "Datos actualizados.", type: "success" }
        : { message: "Sin conexión con el servidor. Ves los últimos datos leídos.", type: "error" }
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className={abierto ? "hidden lg:block" : ""}>
        <Resumen
          conteo={conteo}
          porGravedad={porGravedad}
          atrasadas={atrasadas}
          actividad={actividad}
          updatedAt={updatedAt}
          onActualizar={actualizar}
          actualizando={actualizando}
        />
      </div>

      {productos.length === 0 ? (
        <p className="p-10 text-lg">No hay vulnerabilidades abiertas en estos equipos.</p>
      ) : (
        <div
          className={`grid min-h-0 flex-1 gap-3 p-3 lg:grid-rows-[minmax(0,1fr)] ${
            isAnalyst
              ? "lg:grid-cols-[19rem_minmax(0,1fr)_20rem] 2xl:grid-cols-[22rem_minmax(0,1fr)_25rem]"
              : "lg:grid-cols-[21rem_minmax(0,1fr)]"
          }`}
        >
          <section
            aria-label="Productos vulnerables"
            className={`panel min-h-0 flex-col lg:flex ${abierto ? "hidden" : "flex"}`}
          >
            <div className="space-y-2 border-b border-linea p-3">
              <input
                type="search"
                aria-label="Buscar producto o KB"
                placeholder="Buscar producto o KB"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="campo w-full"
              />
              {!isAnalyst && (
                <select
                  aria-label="Analista"
                  value={analista}
                  onChange={(e) => onAnalista(e.target.value)}
                  className="campo w-full"
                >
                  <option value="">Todos los analistas</option>
                  {analistas.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="min-h-0 flex-1 overflow-auto">
              {visibles.length === 0 ? (
                <p className="p-4">Ningún producto coincide con “{busqueda.trim()}”.</p>
              ) : (
                <ColaProductos
                  productos={visibles}
                  elegido={producto?.nombre}
                  onElegir={onElegir}
                  onCopiar={isAnalyst ? copiarDesdeCola : null}
                  ocupado={ocupado}
                  tamanoLote={preferencias.tamanoLote}
                />
              )}
            </div>
          </section>

          {producto && (
            <div className={`min-h-0 gap-3 lg:contents ${abierto ? "grid" : "hidden"}`}>
              <DetalleProducto
                key={producto.nombre}
                producto={producto}
                soloLectura={!isAnalyst}
                borrador={borradores[producto.nombre]}
                setBorrador={(cambio) =>
                  setBorradores((prev) => ({ ...prev, [producto.nombre]: cambio(prev[producto.nombre]) }))
                }
                preferencias={preferencias}
                onPreferencias={cambiarPreferencias}
                ocupado={ocupado}
                onPonerEnCurso={(equipos) => ponerEnCurso(producto.nombre, equipos)}
                onSoloCopiar={(equipos) => copiarTexto(comoTexto(equipos), equipos.length)}
                onCopiarTexto={(nombres) => copiarTexto(nombres.join("\n"), nombres.length)}
                onDevolver={(equipos) => devolver(producto.nombre, equipos)}
                onGuardar={(resultados) => guardar(producto.nombre, resultados)}
                onVolver={() => onElegir(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};
