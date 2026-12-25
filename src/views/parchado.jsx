import { useMemo, useState } from "react";
import { CheckCircle, RefreshCw, Search, X } from "lucide-react";
import { ProductList } from "../components/ProductList.jsx";
import { ProductDetail } from "../components/ProductDetail.jsx";
import { PATCH_STATE } from "../data/constants.js";
import { agruparPorProducto, contarEstados } from "../utils/parchado.js";
import { copyText } from "../utils/clipboard.js";
import api from "../data/api.js";

const RESUMEN = [
  [PATCH_STATE.PENDING, "parches por tomar", "text-gray-900"],
  [PATCH_STATE.IN_PROGRESS, "en curso", "text-blue-700"],
  [PATCH_STATE.ERROR, "con error", "text-red-700"],
  [PATCH_STATE.PATCHED, "aplicados hoy", "text-green-700"],
];

const mensajeError = (err) =>
  err.response?.data?.message || "No se pudo conectar con el servidor. Inténtalo de nuevo.";

export const Parchado = ({
  assets,
  currentUser,
  isAnalyst,
  updatedAt,
  onRefresh,
  notify,
  scopeIds,
  onClearScope,
  marcas,
  setMarcas,
}) => {
  const [productoElegido, setProductoElegido] = useState(null);
  const [busqueda, setBusqueda] = useState("");
  const [analista, setAnalista] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [actualizando, setActualizando] = useState(false);

  const analistas = useMemo(
    () => [...new Set(assets.map((a) => a.analyst))].sort((a, b) => a.localeCompare(b)),
    [assets]
  );

  const productos = useMemo(
    () =>
      agruparPorProducto(
        assets.filter(
          (a) => (!scopeIds || scopeIds.has(a.id)) && (!analista || a.analyst === analista)
        )
      ),
    [assets, scopeIds, analista]
  );

  const termino = busqueda.trim().toLowerCase();
  const visibles = productos.filter((p) =>
    [p.nombre, ...p.kbs].some((t) => t.toLowerCase().includes(termino))
  );
  // En escritorio siempre hay un detalle abierto; en móvil se entra desde la lista.
  const producto = productos.find((p) => p.nombre === productoElegido) || visibles[0];
  const detalleAbierto = producto?.nombre === productoElegido;
  const conteo = contarEstados(productos.flatMap((p) => p.equipos));

  const actualizar = async () => {
    setActualizando(true);
    const ok = await onRefresh();
    setActualizando(false);
    notify(
      ok
        ? { message: "Datos actualizados.", type: "success" }
        : { message: "No se pudieron actualizar los datos.", type: "error" }
    );
  };

  const copiar = async (valores, que) => {
    const ok = await copyText(valores.join("\n"));
    notify(
      ok
        ? { message: `${valores.length} ${que} en el portapapeles.`, type: "success" }
        : { message: `No se pudieron copiar los ${que}.`, type: "error" }
    );
  };

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true);
    try {
      await accion();
      setProductoElegido(producto.nombre);
      const recargado = await onRefresh();
      notify(
        recargado
          ? { message: mensaje(), type: "success" }
          : { message: `${mensaje()} Falta recargar la lista: usa Actualizar.`, type: "error" }
      );
      return true;
    } catch (err) {
      notify({ message: mensajeError(err), type: "error" });
      return false;
    } finally {
      setOcupado(false);
    }
  };

  const base = { producto: producto?.nombre, analistaId: currentUser.id };

  const limpiarMarcas = (ids) =>
    setMarcas((prev) => {
      const delProducto = { ...prev[producto.nombre] };
      ids.forEach((id) => delete delProducto[id]);
      return { ...prev, [producto.nombre]: delProducto };
    });

  const tomar = async (equipos) => {
    // Se copia antes de llamar a la API: el navegador solo lo permite justo tras el clic.
    const copiado = await copyText(equipos.map((e) => e.name).join("\n"));
    return ejecutar(
      () => api.tomarEquipos({ ...base, equipoIds: equipos.map((e) => e.id) }),
      () =>
        copiado
          ? `${equipos.length} en curso, con los nombres en el portapapeles.`
          : `${equipos.length} en curso. Usa Copiar nombres para llevarte la lista.`
    );
  };

  const devolver = (equipos) => {
    const ids = equipos.map((e) => e.id);
    return ejecutar(
      async () => {
        await api.devolverEquipos({ ...base, equipoIds: ids });
        limpiarMarcas(ids);
      },
      () => `${ids.length} fuera de curso.`
    );
  };

  const guardar = (resultados) =>
    ejecutar(
      async () => {
        await api.registrarResultados({ ...base, ...resultados });
        limpiarMarcas([...resultados.exitosos, ...resultados.errores.map((e) => e.equipoId)]);
      },
      () => `Guardado: ${resultados.exitosos.length} bien, ${resultados.errores.length} con error.`
    );

  return (
    <div className="flex flex-col gap-4 lg:h-full">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        {RESUMEN.map(([estado, label, color]) => (
          <div key={estado} className="text-sm text-gray-600">
            <span className={`text-2xl font-bold mr-1.5 ${color}`}>{conteo[estado]}</span>
            {label}
          </div>
        ))}
        <div className="sm:ml-auto flex items-center gap-3 text-sm text-gray-500">
          {updatedAt && (
            <span>
              Datos leídos a las{" "}
              {updatedAt.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
          <button
            onClick={actualizar}
            disabled={actualizando}
            className="px-3 py-2 flex items-center gap-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw size={16} className={actualizando ? "animate-spin" : ""} />
            Actualizar
          </button>
        </div>
      </div>

      {scopeIds && (
        <div className="flex items-center justify-between gap-3 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
          <span>
            Mostrando solo {scopeIds.size === 1 ? "el equipo elegido" : `los ${scopeIds.size} equipos elegidos`} en
            Workstations.
          </span>
          <button onClick={onClearScope} className="flex items-center gap-1 font-medium hover:underline">
            <X size={14} /> Ver todos
          </button>
        </div>
      )}

      {productos.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-16 text-center">
          <CheckCircle size={48} className="mx-auto mb-4 text-green-500" />
          <p className="font-medium text-gray-900">No hay vulnerabilidades abiertas en estos equipos.</p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden lg:grid lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div
            className={`lg:flex flex-col min-h-0 lg:border-r border-gray-200 ${detalleAbierto ? "hidden" : "flex"}`}
          >
            <div className="p-3 border-b border-gray-200 space-y-2">
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  aria-label="Buscar producto o KB"
                  placeholder="Buscar producto o KB"
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
              {!isAnalyst && (
                <select
                  aria-label="Filtrar por analista"
                  value={analista}
                  onChange={(e) => setAnalista(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                >
                  <option value="">Todos los analistas</option>
                  {analistas.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="flex-1 overflow-auto">
              {visibles.length > 0 ? (
                <ProductList
                  productos={visibles}
                  seleccionado={producto?.nombre}
                  onSelect={setProductoElegido}
                />
              ) : (
                <p className="p-6 text-sm text-center text-gray-500">Ningún producto coincide.</p>
              )}
            </div>
          </div>

          <div className={`lg:block min-h-0 min-w-0 ${detalleAbierto ? "block" : "hidden"}`}>
            {producto && (
              <ProductDetail
                key={producto.nombre}
                producto={producto}
                marcas={marcas[producto.nombre] || {}}
                setMarcas={(cambio) =>
                  setMarcas((prev) => ({
                    ...prev,
                    [producto.nombre]: cambio(prev[producto.nombre] || {}),
                  }))
                }
                soloLectura={!isAnalyst}
                ocupado={ocupado}
                onCopy={copiar}
                onTomar={tomar}
                onDevolver={devolver}
                onGuardar={guardar}
                onBack={() => setProductoElegido(null)}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
