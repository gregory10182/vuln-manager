import { RefreshCw } from "lucide-react";
import { Actividad } from "./Actividad.jsx";
import { PATCH_STATE, SEVERITY_LABEL } from "../data/constants.js";
import { num } from "../utils/parchado.js";

const RADIO = 38;
const VUELTA = 2 * Math.PI * RADIO;

const Avance = ({ hecho, total }) => {
  const parte = total ? hecho / total : 0;
  const texto = parte > 0 && parte < 0.01 ? "<1%" : `${Math.floor(parte * 100)}%`;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 96 96" className="h-24 w-24 shrink-0" role="img" aria-label={`Avance de hoy: ${texto}`}>
        <circle cx="48" cy="48" r={RADIO} fill="none" strokeWidth="9" className="stroke-noche-linea" />
        <circle
          cx="48"
          cy="48"
          r={RADIO}
          fill="none"
          strokeWidth="9"
          strokeDasharray={`${parte * VUELTA} ${VUELTA}`}
          transform="rotate(-90 48 48)"
          className="stroke-noche-bien transition-[stroke-dasharray] duration-700"
        />
        <text x="48" y="55" textAnchor="middle" className="fill-white text-[21px] font-bold">
          {texto}
        </text>
      </svg>
      <div>
        <p className="text-2xl font-bold leading-tight">{num(hecho)} bien hoy</p>
        <p className="text-noche-texto">de {num(total)} parches abiertos</p>
      </div>
    </div>
  );
};

export const Resumen = ({ conteo, porGravedad, atrasadas, actividad, updatedAt, onActualizar, actualizando }) => {
  const maximo = Math.max(1, ...Object.values(porGravedad));
  return (
    <section
      aria-label="Resumen del día"
      className="grid shrink-0 gap-x-10 gap-y-6 bg-petroleo-noche px-4 pb-5 pt-4 text-white sm:grid-cols-2 lg:px-6 xl:grid-cols-[auto_auto_minmax(0,15rem)_minmax(0,1fr)_auto]"
    >
      <Avance hecho={conteo[PATCH_STATE.PATCHED]} total={conteo.total} />

      <dl className="grid content-center gap-y-1 self-center">
        {[
          ["Pendientes", conteo[PATCH_STATE.PENDING], "bg-pendiente"],
          ["En curso", conteo[PATCH_STATE.IN_PROGRESS], "bg-curso"],
          ["Con error", conteo[PATCH_STATE.ERROR], "bg-noche-fallo"],
        ].map(([label, valor, color]) => (
          <div key={label} className="flex items-baseline gap-3">
            <dt className="flex w-28 items-center gap-2 text-noche-texto">
              <span className={`h-2.5 w-2.5 rounded-sm ${color}`} />
              {label}
            </dt>
            <dd className="text-xl font-bold leading-snug">{num(valor)}</dd>
          </div>
        ))}
      </dl>

      <div className="hidden self-center text-sm sm:block">
        <p className="font-semibold">Faltan, por gravedad</p>
        <ul className="mt-1.5 space-y-1">
          {Object.entries(SEVERITY_LABEL).map(([id, label]) => (
            <li key={id} className="grid grid-cols-[3.5rem_minmax(0,1fr)_3rem] items-center gap-2">
              <span className="text-noche-texto">{label}</span>
              <span className="h-2 rounded-r bg-white/85" style={{ width: `${(porGravedad[id] / maximo) * 100}%` }} />
              <span className="text-right font-semibold">{num(porGravedad[id])}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="hidden self-center sm:block">
        {actividad ? <Actividad dias={actividad} /> : <p className="text-noche-texto">Leyendo actividad…</p>}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 self-center text-sm sm:col-span-2 xl:col-span-1 xl:w-44 xl:flex-col xl:items-stretch">
        <button
          onClick={onActualizar}
          disabled={actualizando}
          className="boton border border-white/40 text-white hover:bg-white/10"
        >
          <RefreshCw size={16} className={actualizando ? "animate-spin" : ""} />
          Actualizar datos
        </button>
        {updatedAt && (
          <span className="text-noche-texto xl:text-center">
            Leídos a las{" "}
            {updatedAt.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false })}
          </span>
        )}
        {atrasadas > 0 && (
          <span className="font-semibold text-curso xl:text-center">
            {atrasadas === 1 ? "1 crítica lleva" : `${num(atrasadas)} críticas llevan`} más de 30 días
          </span>
        )}
      </div>
    </section>
  );
};
