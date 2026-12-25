import { Loader2 } from "lucide-react";
import { MOTIVOS_ERROR } from "../data/constants.js";
import { hoyLocal, num } from "../utils/parchado.js";

const MAX_NOMBRES = 5;

const listaCorta = (nombres) =>
  nombres.slice(0, MAX_NOMBRES).join(", ") +
  (nombres.length > MAX_NOMBRES ? ` y ${num(nombres.length - MAX_NOMBRES)} más` : "");

const Lista = ({ id, titulo, cantidad, color, borde, ...props }) => (
  <div>
    <label htmlFor={id} className={`flex justify-between rounded-t-md px-3 py-1.5 font-bold text-white ${color}`}>
      {titulo}
      <span>{num(cantidad)}</span>
    </label>
    <textarea
      id={id}
      spellCheck={false}
      className={`block h-24 w-full 2xl:h-36 resize-y rounded-b-md border-2 border-t-0 bg-white px-3 py-2 text-[15px] leading-snug placeholder:text-tinta-suave ${borde}`}
      {...props}
    />
  </div>
);

export const PanelResultados = ({
  borrador,
  onCambiar,
  leido,
  resultados,
  lotes,
  sinResultado,
  ocupado,
  onGuardar,
  onCopiarTexto,
}) => {
  const valores = [...resultados.values()];
  const bien = valores.filter((r) => r.ok).length;
  const errores = valores.length - bien;
  const sinMotivo = valores.filter((r) => !r.ok && !r.mensaje).length;
  const enCurso = lotes.reduce((suma, l) => suma + l.cantidad, 0);

  return (
    <section aria-labelledby="titulo-resultados" className="flex min-h-0 flex-col">
      <h3 id="titulo-resultados" className="border-b border-linea px-4 py-2 text-lg font-bold">
        Pegar resultados
      </h3>

      <div className="flex-1 space-y-3 overflow-auto px-4 py-3">
        <Lista
          id="lista-bien"
          titulo="Respondieron bien"
          cantidad={bien}
          color="bg-bien"
          borde="border-bien"
          placeholder="Un nombre o IP por línea"
          value={borrador.textoBien}
          onChange={(e) => onCambiar({ textoBien: e.target.value })}
        />
        <div>
          <Lista
            id="lista-error"
            titulo="Tuvieron error"
            cantidad={errores}
            color="bg-fallo"
            borde="border-fallo"
            placeholder="Nombre o IP. También equipo y motivo, copiados de una planilla"
            value={borrador.textoError}
            onChange={(e) => onCambiar({ textoError: e.target.value })}
          />
          <label htmlFor="motivo" className="sr-only">
            Motivo para los que no lo traen
          </label>
          <input
            id="motivo"
            list="motivos-error"
            value={borrador.motivo}
            onChange={(e) => onCambiar({ motivo: e.target.value })}
            placeholder="Motivo para los que no lo traen"
            className={`campo mt-2 w-full ${sinMotivo > 0 ? "border-2 border-fallo" : ""}`}
          />
        </div>

        {enCurso > 0 && (
          <label className="block text-[15px]">
            El resto de los que están en curso
            <select
              value={borrador.resto}
              onChange={(e) => onCambiar({ resto: e.target.value })}
              className="campo mt-1 w-full"
            >
              <option value="">Sigue en curso</option>
              <option value="todos">Respondió bien ({num(enCurso)} en curso)</option>
              {lotes.length > 1 &&
                lotes.map((l) => (
                  <option key={l.id} value={l.id}>
                    Respondió bien solo el {l.nombre.toLowerCase()} ({num(l.cantidad)})
                  </option>
                ))}
            </select>
          </label>
        )}

        {leido.desconocidos.length > 0 && (
          <p className="border-l-4 border-curso bg-curso-claro px-3 py-2 text-[15px]">
            <strong>{num(leido.desconocidos.length)} no se guardarán.</strong> No están vulnerables en este producto o la
            IP se repite: {listaCorta(leido.desconocidos)}.{" "}
            <button onClick={() => onCopiarTexto(leido.desconocidos)} className="enlace">
              Copiar lista
            </button>
          </p>
        )}
        {leido.repetidos.length > 0 && (
          <p className="border-l-4 border-curso bg-curso-claro px-3 py-2 text-[15px]">
            <strong>{num(leido.repetidos.length)} están en ambas listas</strong> y se guardarán con error:{" "}
            {listaCorta(leido.repetidos)}.
          </p>
        )}
      </div>

      <div className="space-y-2 border-t border-linea px-4 py-3">
        <label className="flex items-center justify-between gap-2 text-[15px]">
          Fecha de parchado
          <input
            type="date"
            max={hoyLocal()}
            value={borrador.fecha || hoyLocal()}
            onChange={(e) => onCambiar({ fecha: e.target.value === hoyLocal() ? "" : e.target.value })}
            className="campo py-1.5"
          />
        </label>
        <button
          onClick={onGuardar}
          disabled={ocupado || valores.length === 0 || sinMotivo > 0}
          className="boton-principal w-full py-3 text-base"
        >
          {ocupado && <Loader2 size={18} className="animate-spin" />}
          {valores.length === 0 ? "Guardar resultados" : `Guardar ${num(bien)} bien y ${num(errores)} con error`}
        </button>
        <p role="status" className="min-h-5 text-center text-sm">
          {sinMotivo > 0 ? (
            <span className="font-semibold text-fallo">Falta el motivo de {num(sinMotivo)} con error</span>
          ) : (
            valores.length > 0 &&
            sinResultado > 0 && <span className="text-tinta-suave">{num(sinResultado)} seguirán en curso</span>
          )}
        </p>
      </div>

      <datalist id="motivos-error">
        {MOTIVOS_ERROR.map((m) => (
          <option key={m} value={m} />
        ))}
      </datalist>
    </section>
  );
};
