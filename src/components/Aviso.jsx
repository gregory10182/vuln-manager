import { AlertTriangle, Check, X } from "lucide-react";

export const Aviso = ({ message, type, accion, onClose }) => {
  const error = type === "error";
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center">
      {message && (
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-md px-4 py-3 text-white shadow-xl ${
            error ? "bg-fallo" : "bg-tinta"
          }`}
        >
          {error ? <AlertTriangle size={20} className="shrink-0" /> : <Check size={20} className="shrink-0" />}
          <span className="font-medium">{message}</span>
          {accion && (
            <button
              onClick={() => {
                onClose();
                accion.onClick();
              }}
              className="font-bold text-curso underline underline-offset-4"
            >
              {accion.label}
            </button>
          )}
          <button onClick={onClose} aria-label="Cerrar aviso" className="p-1">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
};
