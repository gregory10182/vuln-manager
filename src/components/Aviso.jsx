import { AlertTriangle, Check, X } from "lucide-react";

export const Aviso = ({ message, type, onClose }) => {
  const error = type === "error";
  return (
    <div role="status" className="fixed inset-x-4 bottom-4 z-50 flex justify-center pointer-events-none">
      {message && (
        <div
          className={`pointer-events-auto flex items-center gap-3 rounded-md px-4 py-3 text-white shadow-xl ${
            error ? "bg-fallo" : "bg-tinta"
          }`}
        >
          {error ? <AlertTriangle size={20} /> : <Check size={20} />}
          <span className="font-medium">{message}</span>
          <button onClick={onClose} aria-label="Cerrar aviso" className="p-1">
            <X size={18} />
          </button>
        </div>
      )}
    </div>
  );
};
