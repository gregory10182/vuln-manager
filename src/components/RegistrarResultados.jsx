import { Loader2 } from "lucide-react";
import { MOTIVOS_ERROR } from "../data/constants.js";
import { hoyLocal, num } from "../utils/parchado.js";

const MAX_NOMBRES = 8;

const listaCorta = (nombres) =>
  nombres.slice(0, MAX_NOMBRES).join(", ") +
  (nombres.length > MAX_NOMBRES ? ` y ${num(nombres.length - MAX_NOMBRES)} más` : "");

export const RegistrarResultados = ({
  borrador,
  onCambiar,
  leido,
  resultados,
  enCursoSinResultado,
  hayEnCurso,
  ocupado,
  onGuardar,
  onCopiar,
}) => {
  const valores = [...resultados.values()];
  const bien = valores.filter((r) => r.ok).length;
  const errores = valores.length - bien;
  const sinMotivo = valores.filter((r) => !r.ok && !r.mensaje).length;

  return (
    <section aria-label="Registrar resultados">
      <div className="grid gap-5 md:grid-cols-2">
        <div className="flex flex-col">
          <label htmlFor="lista-bien" className="rounded-t-md bg-bien px-4 py-2.5 text-lg font-bold text-white">
            Respondieron bien
          </label>
          <textarea
            id="lista-bien"
            value={borrador.textoBien}
            onChange={(e) => onCambiar({ textoBien: e.target.value })}
            placeholder="Pega aquí la lista, un nombre o IP por línea"
            spellCheck={false}
            className="h-44 w-full resize-y rounded-b-md border-2 border-t-0 border-bien bg-white p-4 leading-relaxed placeholder:text-tinta-suave"
          />
          {hayEnCurso && (
            <label className="mt-3 flex items-start gap-3">
              <input
                type="checkbox"
                className="casilla mt-0.5"
                checked={borrador.restoBien}
                onChange={(e) => onCambiar({ restoBien: e.target.checked })}
              />
              Dar por buenos todos los que estén en curso y no tengan error
            </label>
          )}
        </div>

        <div className="flex flex-col">
          <label htmlFor="lista-error" className="rounded-t-md bg-fallo px-4 py-2.5 text-lg font-bold text-white">
            Tuvieron error
          </label>
          <textarea
            id="lista-error"
            value={borrador.textoError}
            onChange={(e) => onCambiar({ textoError: e.target.value })}
            placeholder="Pega aquí la lista, o dos columnas de una planilla: equipo y motivo"
            spellCheck={false}
            className="h-44 w-full resize-y rounded-b-md border-2 border-t-0 border-fallo bg-white p-4 leading-relaxed placeholder:text-tinta-suave"
          />
          <label htmlFor="motivo" className="mt-3 flex flex-wrap items-center gap-3">
            Motivo, si la lista no lo trae
            <input
              id="motivo"
              list="motivos-error"
              value={borrador.motivo}
              onChange={(e) => onCambiar({ motivo: e.target.value })}
              placeholder="Elige uno o escríbelo"
              className="campo min-w-0 flex-1 basis-52"
            />
          </label>
        </div>
      </div>

      {(leido.desconocidos.length > 0 || leido.repetidos.length > 0) && (
        <div className="mt-5 space-y-2 border-l-4 border-curso bg-curso-claro px-4 py-3">
          {leido.desconocidos.length > 0 && (
            <p>
              <strong>No se guardarán {num(leido.desconocidos.length)}</strong> porque no aparecen vulnerables en este
              producto, o su IP está en más de un equipo: {listaCorta(leido.desconocidos)}.{" "}
              <button onClick={() => onCopiar(leido.desconocidos, "sin reconocer")} className="enlace">
                Copiar lista
              </button>
            </p>
          )}
          {leido.repetidos.length > 0 && (
            <p>
              <strong>{num(leido.repetidos.length)} están en ambas listas</strong> y se guardarán con error:{" "}
              {listaCorta(leido.repetidos)}.
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          onClick={onGuardar}
          disabled={ocupado || valores.length === 0 || sinMotivo > 0}
          className="boton-principal px-5 py-3 text-lg"
        >
          {ocupado && <Loader2 size={18} className="animate-spin" />}
          {valores.length === 0
            ? "Guardar resultados"
            : `Guardar ${num(bien)} bien y ${num(errores)} con error`}
        </button>
        <label className="flex items-center gap-2">
          Parchados el
          <input
            type="date"
            max={hoyLocal()}
            value={borrador.fecha || hoyLocal()}
            onChange={(e) => onCambiar({ fecha: e.target.value === hoyLocal() ? "" : e.target.value })}
            className="campo py-2"
          />
        </label>
        <p role="status">
          {sinMotivo > 0 ? (
            <span className="font-semibold text-fallo">Falta el motivo de {num(sinMotivo)} con error</span>
          ) : (
            valores.length > 0 &&
            enCursoSinResultado > 0 && (
              <span className="text-tinta-suave">{num(enCursoSinResultado)} seguirán en curso</span>
            )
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
