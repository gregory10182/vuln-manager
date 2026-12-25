import { useEffect, useState } from "react";
import { copyText } from "../utils/clipboard.js";
import { equiposTexto, formatDia, num } from "../utils/parchado.js";
import api from "../data/api.js";

const MAX_NOMBRES = 200;

const titularDia = (fecha) =>
  fecha.toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

const agruparPorDia = (acciones) => {
  const dias = new Map();
  acciones.forEach((a) => {
    const dia = titularDia(new Date(a.createdAt));
    if (!dias.has(dia)) dias.set(dia, []);
    dias.get(dia).push(a);
  });
  return [...dias];
};

export const Historial = ({ analistaId, avisar }) => {
  const [acciones, setAcciones] = useState(null);
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .getHistorial(analistaId, controller.signal)
      .then(setAcciones)
      .catch(() => !controller.signal.aborted && setFallo(true));
    return () => controller.abort();
  }, [analistaId]);

  const copiar = async (nombres) => {
    const ok = await copyText(nombres.join("\n"));
    avisar(
      ok
        ? { message: `Copiado: ${num(nombres.length)} nombres`, type: "success" }
        : { message: "El navegador no permitió copiar", type: "error" }
    );
  };

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">Historial</h1>
      {fallo && <p className="mt-8 text-lg">No se pudo leer el historial. Vuelve a abrir esta página para reintentar.</p>}
      {!fallo && !acciones && <p className="mt-8 text-lg">Leyendo historial…</p>}
      {acciones?.length === 0 && (
        <p className="mt-8 text-lg">Cuando guardes resultados de un parchado, quedarán registrados aquí.</p>
      )}

      {agruparPorDia(acciones || []).map(([dia, lista]) => (
        <section key={dia} className="mt-9">
          <h2 className="border-b-2 border-tinta pb-2 text-lg font-bold first-letter:uppercase">{dia}</h2>
          <ul className="divide-y divide-linea">
            {lista.map((a) => {
              const bien = a.tipo === "parchado";
              return (
                <li key={a.id}>
                  <details>
                    <summary className="grid cursor-pointer gap-x-6 gap-y-1 px-2 py-4 hover:bg-white md:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1.4fr)]">
                      <span className="text-tinta-suave">
                        {new Date(a.createdAt).toLocaleTimeString("es-CL", {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                        })}
                      </span>
                      <span>
                        <span className="block text-lg font-semibold">{a.producto}</span>
                        {!analistaId && <span className="block text-tinta-suave">{a.analista}</span>}
                      </span>
                      <span>
                        <span className={`block font-semibold ${bien ? "text-bien" : "text-fallo"}`}>
                          {equiposTexto(a.cantidad)} {bien ? "bien" : "con error"}
                        </span>
                        <span className="block text-tinta-suave">
                          {bien ? `Parchados el ${formatDia(a.fechaParchado)}` : a.errorDescripcion}
                        </span>
                      </span>
                    </summary>
                    <div className="px-2 pb-5 md:pl-[5.5rem]">
                      <p className="max-w-prose break-words">
                        {a.maquinas.slice(0, MAX_NOMBRES).join(", ")}
                        {a.maquinas.length > MAX_NOMBRES && ` y ${num(a.maquinas.length - MAX_NOMBRES)} más`}
                      </p>
                      <button onClick={() => copiar(a.maquinas)} className="enlace mt-2">
                        Copiar nombres
                      </button>
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </>
  );
};
