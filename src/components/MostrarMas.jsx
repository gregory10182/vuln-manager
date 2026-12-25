import { num } from "../utils/parchado.js";

export const MostrarMas = ({ visibles, total, onClick }) =>
  total > visibles && (
    <p className="py-5 text-center text-tinta-suave">
      Ves {num(visibles)} de {num(total)}.{" "}
      <button onClick={onClick} className="enlace">
        Mostrar más
      </button>
    </p>
  );
