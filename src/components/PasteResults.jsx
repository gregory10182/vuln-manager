import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { PATCH_STATE } from "../data/constants.js";
import { hoyLocal, interpretarResultados } from "../utils/parchado.js";

const MAX_VISIBLES = 10;

const num = (n) => n.toLocaleString("es-CL");

const listaCorta = (nombres) =>
  nombres.slice(0, MAX_VISIBLES).join(", ") +
  (nombres.length > MAX_VISIBLES ? ` y ${num(nombres.length - MAX_VISIBLES)} más` : "");

export const PasteResults = ({ equipos, ocupado, onGuardar, onCopy, onClose }) => {
  const [textoBien, setTextoBien] = useState("");
  const [textoError, setTextoError] = useState("");
  const [motivo, setMotivo] = useState("");
  const [restoBien, setRestoBien] = useState(false);
  const [fecha, setFecha] = useState("");

  const leido = useMemo(
    () => interpretarResultados({ textoBien, textoError, equipos }),
    [textoBien, textoError, equipos]
  );

  const enCurso = equipos.filter((e) => e.estado === PATCH_STATE.IN_PROGRESS);
  const conResultado = new Set([...leido.bien, ...leido.errores.map((e) => e.equipoId)]);
  const resto = enCurso.filter((e) => !conResultado.has(e.id)).map((e) => e.id);

  const exitosos = restoBien ? [...leido.bien, ...resto] : leido.bien;
  const errores = leido.errores.map((e) => ({ ...e, mensaje: e.mensaje || motivo.trim() }));
  const sinMotivo = errores.filter((e) => !e.mensaje).length;
  const total = exitosos.length + errores.length;

  return (
    <div className="p-4 space-y-4 overflow-auto flex-1">
      <p className="text-sm text-gray-600">
        Pega nombres o IP, uno por línea. No hace falta haber tomado los equipos antes.
      </p>

      <div className="grid md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="paste-ok" className="block text-sm font-medium text-green-800 mb-1">
            Respondieron bien ({num(leido.bien.length)})
          </label>
          <textarea
            id="paste-ok"
            autoFocus
            value={textoBien}
            onChange={(e) => setTextoBien(e.target.value)}
            spellCheck={false}
            className="w-full h-48 p-2 border border-green-300 rounded-lg text-sm font-mono"
          />
          {enCurso.length > 0 && (
            <label className="mt-2 flex items-start gap-2 text-sm text-gray-700">
              <input
                type="checkbox"
                className="mt-0.5"
                checked={restoBien}
                onChange={(e) => setRestoBien(e.target.checked)}
              />
              Los demás en curso ({num(resto.length)}) también respondieron bien
            </label>
          )}
        </div>

        <div>
          <label htmlFor="paste-errors" className="block text-sm font-medium text-red-800 mb-1">
            Tuvieron error ({num(leido.errores.length)})
          </label>
          <textarea
            id="paste-errors"
            value={textoError}
            onChange={(e) => setTextoError(e.target.value)}
            spellCheck={false}
            className="w-full h-48 p-2 border border-red-300 rounded-lg text-sm font-mono"
          />
          <label htmlFor="paste-reason" className="mt-2 block text-sm text-gray-700">
            Motivo del error
          </label>
          <input
            id="paste-reason"
            list="motivos-error"
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            placeholder="Elige uno o escribe el tuyo"
            className="mt-1 w-full p-2 border border-gray-300 rounded-lg text-sm"
          />
          <p className="mt-1 text-xs text-gray-500">
            Si copias dos columnas de una planilla (equipo y motivo), cada equipo queda con su propio motivo.
          </p>
        </div>
      </div>

      {leido.desconocidos.length > 0 && (
        <div className="text-sm text-orange-800 bg-orange-50 border border-orange-200 rounded-lg p-3">
          <p>
            <strong>{num(leido.desconocidos.length)} sin reconocer.</strong> No se guardarán, porque no aparecen
            vulnerables en esta lista o la IP se repite: {listaCorta(leido.desconocidos)}
          </p>
          <button
            onClick={() => onCopy(leido.desconocidos, "sin reconocer")}
            className="mt-1 font-medium underline"
          >
            Copiar los no reconocidos
          </button>
        </div>
      )}
      {leido.repetidos.length > 0 && (
        <p className="text-sm text-orange-800 bg-orange-50 border border-orange-200 rounded-lg p-3">
          <strong>{num(leido.repetidos.length)} en ambas listas.</strong> Se guardarán con error:{" "}
          {listaCorta(leido.repetidos)}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          onClick={() => onGuardar({ exitosos, errores, fechaParchado: fecha || null })}
          disabled={ocupado || total === 0 || sinMotivo > 0}
          className="px-4 py-2 text-sm font-medium flex items-center gap-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {ocupado && <Loader2 size={16} className="animate-spin" />}
          Guardar {num(exitosos.length)} bien y {num(errores.length)} con error
        </button>
        <button
          onClick={onClose}
          className="px-3 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancelar
        </button>
        <label className="text-sm text-gray-600 flex items-center gap-2">
          Fecha de parchado
          <input
            type="date"
            max={hoyLocal()}
            value={fecha || hoyLocal()}
            onChange={(e) => setFecha(e.target.value === hoyLocal() ? "" : e.target.value)}
            className="p-1.5 border border-gray-300 rounded-lg bg-white"
          />
        </label>
        {sinMotivo > 0 && (
          <span className="text-sm text-red-700" role="status">
            Falta el motivo en {num(sinMotivo)} con error
          </span>
        )}
      </div>
    </div>
  );
};
