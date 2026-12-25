import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Barra, Leyenda } from "../components/Barra.jsx";
import { PATCH_STATE, SEVERITY_LABEL } from "../data/constants.js";
import { contarEstados, equiposTexto, estaListo, num } from "../utils/parchado.js";

const siguientePaso = (conteo) => {
  const partes = [
    [conteo[PATCH_STATE.IN_PROGRESS], "en curso"],
    [conteo[PATCH_STATE.ERROR], "con error"],
    [conteo[PATCH_STATE.PENDING], "por tomar"],
  ].filter(([n]) => n > 0);
  if (partes.length === 0) return `${num(conteo.total)} parchados`;
  return partes.map(([n, texto]) => `${num(n)} ${texto}`).join(", ");
};

const agrupar = (productos) => {
  const grupos = new Map([["En curso", []]]);
  Object.values(SEVERITY_LABEL).forEach((s) => grupos.set(`Gravedad ${s.toLowerCase()}`, []));
  grupos.set("Sin gravedad informada", []);
  grupos.set("Terminados hoy", []);

  productos.forEach((p) => {
    let grupo = SEVERITY_LABEL[p.severity]
      ? `Gravedad ${SEVERITY_LABEL[p.severity].toLowerCase()}`
      : "Sin gravedad informada";
    if (estaListo(p.conteo)) grupo = "Terminados hoy";
    else if (p.conteo[PATCH_STATE.IN_PROGRESS] > 0) grupo = "En curso";
    grupos.get(grupo).push(p);
  });
  return [...grupos].filter(([, lista]) => lista.length > 0);
};

export const Hoy = ({
  productos,
  criticasAtrasadas,
  isAnalyst,
  analistas,
  analista,
  onAnalista,
  updatedAt,
  onActualizar,
  onAbrir,
}) => {
  const [busqueda, setBusqueda] = useState("");
  const [actualizando, setActualizando] = useState(false);

  const conteo = contarEstados(productos.flatMap((p) => p.equipos));
  const faltan = conteo.total - conteo[PATCH_STATE.PATCHED];
  const equiposPendientes = new Set(
    productos.flatMap((p) => p.equipos.filter((e) => e.estado !== PATCH_STATE.PATCHED).map((e) => e.id))
  ).size;

  const termino = busqueda.trim().toLowerCase();
  const visibles = productos.filter((p) => [p.nombre, ...p.kbs].some((t) => t.toLowerCase().includes(termino)));
  const maximo = Math.max(0, ...productos.map((p) => p.equipos.length));

  const actualizar = async () => {
    setActualizando(true);
    await onActualizar();
    setActualizando(false);
  };

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-3xl font-bold sm:text-4xl">
            {faltan > 0
              ? `${faltan === 1 ? "Falta 1 parche" : `Faltan ${num(faltan)} parches`} por aplicar`
              : "No queda nada por parchar"}
          </h1>
          <p className="mt-2 max-w-2xl text-lg text-tinta-suave">
            {faltan > 0 && `Están en ${equiposTexto(equiposPendientes)}. `}
            {conteo[PATCH_STATE.PATCHED] > 0 && `Hoy ya se aplicaron ${num(conteo[PATCH_STATE.PATCHED])}. `}
            {criticasAtrasadas > 0 && (
              <span className="font-semibold text-fallo">
                {criticasAtrasadas === 1
                  ? "1 vulnerabilidad crítica lleva más de 30 días abierta."
                  : `${num(criticasAtrasadas)} vulnerabilidades críticas llevan más de 30 días abiertas.`}
              </span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-4 text-tinta-suave">
          {updatedAt && (
            <span>
              Datos leídos a las{" "}
              {updatedAt.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false })}
            </span>
          )}
          <button onClick={actualizar} disabled={actualizando} className="boton-secundario">
            <RefreshCw size={18} className={actualizando ? "animate-spin" : ""} />
            Actualizar
          </button>
        </div>
      </div>

      {productos.length > 0 && (
        <>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <input
              type="search"
              aria-label="Buscar producto o KB"
              placeholder="Buscar producto o KB"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="campo w-full sm:w-72"
            />
            {!isAnalyst && (
              <select
                aria-label="Analista"
                value={analista}
                onChange={(e) => onAnalista(e.target.value)}
                className="campo w-full sm:w-auto"
              >
                <option value="">Todos los analistas</option>
                {analistas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            )}
            <Leyenda />
          </div>

          {visibles.length === 0 && (
            <p className="mt-10 text-lg">Ningún producto coincide con “{busqueda.trim()}”.</p>
          )}

          {agrupar(visibles).map(([titulo, lista]) => (
            <section key={titulo} className="mt-9">
              <h2 className="border-b-2 border-tinta pb-2 text-lg font-bold">{titulo}</h2>
              <ul className="divide-y divide-linea">
                {lista.map((p) => (
                  <li key={p.nombre}>
                    <button
                      onClick={() => onAbrir(p.nombre)}
                      className="grid w-full items-center gap-x-6 gap-y-2 px-2 py-4 text-left hover:bg-white md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)_minmax(0,17rem)]"
                    >
                      <span>
                        <span className="block text-lg font-semibold">{p.nombre}</span>
                        {p.kbs.length > 0 && <span className="block text-tinta-suave">{p.kbs.join(", ")}</span>}
                      </span>
                      <Barra conteo={p.conteo} maximo={maximo} />
                      <span>
                        <span className="block font-semibold">{siguientePaso(p.conteo)}</span>
                        <span className="block text-tinta-suave">Hasta {p.diasAbierto} días abierta</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </>
      )}
    </>
  );
};
