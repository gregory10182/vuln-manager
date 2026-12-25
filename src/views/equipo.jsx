import { ArrowLeft } from "lucide-react";
import { OPEN_STATUSES, SEVERITY_LABEL, SEVERITY_WEIGHT, STATUS_LABEL } from "../data/constants.js";
import { formatDia } from "../utils/parchado.js";

const Vulnerabilidad = ({ vuln, abierta }) => (
  <li className="grid gap-x-6 gap-y-1 py-4 md:grid-cols-[minmax(0,1fr)_14rem]">
    <div>
      <p className="text-lg font-semibold">{vuln.name}</p>
      <p className="text-tinta-suave">
        {vuln.product}, {vuln.cve.toLowerCase()}
      </p>
      {abierta && vuln.error && <p className="mt-1 text-fallo">Último error: {vuln.errorDescription}</p>}
    </div>
    <div>
      <p className="font-semibold">
        {SEVERITY_LABEL[vuln.severity] || "Sin gravedad"}, {(STATUS_LABEL[vuln.status] || vuln.status).toLowerCase()}
      </p>
      {abierta && vuln.diasAbierto !== null && (
        <p className={vuln.severity === "Critical" && vuln.diasAbierto > 30 ? "font-semibold text-fallo" : ""}>
          {vuln.diasAbierto} días abierta
        </p>
      )}
      {vuln.lastPatched && <p className="text-tinta-suave">Parchada el {formatDia(vuln.lastPatched)}</p>}
    </div>
  </li>
);

export const Equipo = ({ equipo, onVolver, onParchar }) => {
  if (!equipo) {
    return (
      <p className="text-lg">
        Este equipo no está entre los que puedes ver.{" "}
        <button onClick={onVolver} className="enlace">
          Volver a Equipos
        </button>
      </p>
    );
  }

  const abiertas = equipo.vulnerabilities
    .filter((v) => OPEN_STATUSES.includes(v.status))
    .sort((a, b) => (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0));
  const cerradas = equipo.vulnerabilities.filter((v) => !OPEN_STATUSES.includes(v.status));
  const datos = [
    ["Sistema", equipo.os],
    ["IP", equipo.ip],
    ["Usuario", equipo.user],
    ["Analista", equipo.analyst],
    ["Riesgo", `${equipo.riskScore} de 100`],
  ];

  return (
    <>
      <button onClick={onVolver} className="inline-flex items-center gap-2 font-semibold text-petroleo hover:underline">
        <ArrowLeft size={18} /> Equipos
      </button>
      <h1 className="mt-3 break-words text-3xl font-bold sm:text-4xl">{equipo.name}</h1>
      <dl className="mt-4 flex flex-wrap gap-x-10 gap-y-3">
        {datos.map(([titulo, valor]) => (
          <div key={titulo}>
            <dt className="text-tinta-suave">{titulo}</dt>
            <dd className="font-semibold">{valor || "Sin dato"}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 flex flex-wrap items-end justify-between gap-3 border-b-2 border-tinta pb-2">
        <h2 className="text-lg font-bold">
          {abiertas.length === 0 ? "Sin vulnerabilidades abiertas" : `Abiertas (${abiertas.length})`}
        </h2>
        {abiertas.length > 0 && (
          <button onClick={() => onParchar([equipo.id])} className="boton-principal">
            Ver parches de este equipo
          </button>
        )}
      </div>
      <ul className="divide-y divide-linea">
        {abiertas.map((v) => (
          <Vulnerabilidad key={v.id} vuln={v} abierta />
        ))}
      </ul>

      {cerradas.length > 0 && (
        <details className="mt-8">
          <summary className="cursor-pointer text-lg font-bold">Corregidas ({cerradas.length})</summary>
          <ul className="mt-2 divide-y divide-linea border-t border-linea">
            {cerradas.map((v) => (
              <Vulnerabilidad key={v.id} vuln={v} />
            ))}
          </ul>
        </details>
      )}
    </>
  );
};
