import { useMemo, useState } from "react";
import { hoyLocal } from "../utils/parchado.js";

const INICIALES = { texto: "", producto: "", analista: "", riesgoMinimo: 0, ocultarParchadosHoy: false };

export function useFilters(assets) {
  const [filtros, setFiltros] = useState(INICIALES);

  const equipos = useMemo(() => {
    const texto = filtros.texto.trim().toLowerCase();
    const producto = filtros.producto.trim().toLowerCase();
    const hoy = hoyLocal();

    return assets.filter((a) => {
      const coincideTexto = [a.name, a.ip, a.user].some((t) => (t || "").toLowerCase().includes(texto));
      const coincideProducto =
        (!producto && !filtros.ocultarParchadosHoy) ||
        a.vulnerabilities.some(
          (v) =>
            `${v.product} ${v.name}`.toLowerCase().includes(producto) &&
            !(filtros.ocultarParchadosHoy && v.lastPatched === hoy)
        );
      return (
        coincideTexto &&
        coincideProducto &&
        (!filtros.analista || a.analyst === filtros.analista) &&
        a.riskScore >= filtros.riesgoMinimo
      );
    });
  }, [assets, filtros]);

  return {
    equipos,
    filtros,
    cambiarFiltro: (cambio) => setFiltros((prev) => ({ ...prev, ...cambio })),
    limpiarFiltros: () => setFiltros(INICIALES),
  };
}
