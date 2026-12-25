import { useState } from "react";
import { reconocerEquipos } from "../utils/parchado.js";

export const PasteErrors = ({ equipos, onApply, onClose }) => {
  const [texto, setTexto] = useState("");
  const [motivo, setMotivo] = useState("");

  const { ids, desconocidos } = reconocerEquipos(texto, equipos);

  return (
    <div className="border border-red-200 bg-red-50 rounded-lg p-4 space-y-3">
      <div>
        <label htmlFor="paste-errors" className="block text-sm font-medium text-gray-800 mb-1">
          Equipos que fallaron
        </label>
        <textarea
          id="paste-errors"
          autoFocus
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Pega nombres o IP, uno por línea"
          className="w-full h-24 p-2 border border-gray-300 rounded-lg text-sm font-mono bg-white"
        />
        {texto.trim() && (
          <p className="text-xs text-gray-600 mt-1" role="status">
            {ids.length} de {equipos.length} equipos en curso reconocidos.
            {desconocidos.length > 0 && (
              <span className="text-red-700">
                {" "}
                No coinciden con un solo equipo en curso: {desconocidos.join(", ")}
              </span>
            )}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="paste-reason" className="block text-sm font-medium text-gray-800 mb-1">
          Motivo del error
        </label>
        <input
          id="paste-reason"
          list="motivos-error"
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Elige uno o escribe el tuyo"
          className="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
        />
      </div>
      <div className="flex gap-2">
        <button
          onClick={() => onApply(ids, motivo.trim())}
          disabled={ids.length === 0 || !motivo.trim()}
          className="px-3 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Marcar {ids.length} con error
        </button>
        <button
          onClick={onClose}
          className="px-3 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancelar
        </button>
      </div>
    </div>
  );
};
