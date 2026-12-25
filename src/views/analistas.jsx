import { useMemo } from "react";
import { Barra, Leyenda } from "../components/Barra.jsx";
import { PATCH_STATE } from "../data/constants.js";
import { agruparPorProducto, contarEstados, equiposTexto, num } from "../utils/parchado.js";

export const Analistas = ({ nombres, assets, onAbrir }) => {
  const filas = useMemo(
    () =>
      nombres.map((nombre) => {
        const equipos = assets.filter((a) => a.analyst === nombre);
        return {
          nombre,
          asignados: equipos.length,
          conteo: contarEstados(agruparPorProducto(equipos).flatMap((p) => p.equipos)),
        };
      }),
    [nombres, assets]
  );
  const maximo = Math.max(0, ...filas.map((f) => f.conteo.total));

  return (
    <>
      <h1 className="text-3xl font-bold sm:text-4xl">Analistas</h1>
      <p className="mb-6 mt-2 text-lg text-tinta-suave">Parches asignados a cada persona y en qué etapa van.</p>
      <Leyenda />
      <ul className="mt-6 divide-y divide-linea border-t-2 border-tinta">
        {filas.map(({ nombre, asignados, conteo }) => (
          <li key={nombre}>
            <button
              onClick={() => onAbrir(nombre)}
              className="grid w-full items-center gap-x-6 gap-y-2 px-2 py-4 text-left hover:bg-white md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)_minmax(0,16rem)]"
            >
              <span>
                <span className="block text-lg font-semibold">{nombre}</span>
                <span className="block text-tinta-suave">{equiposTexto(asignados)}</span>
              </span>
              <Barra conteo={conteo} maximo={maximo} />
              <span>
                <span className="block font-semibold">
                  {num(conteo[PATCH_STATE.PATCHED])} de {num(conteo.total)} aplicados hoy
                </span>
                {conteo[PATCH_STATE.ERROR] > 0 && (
                  <span className="block text-fallo">{num(conteo[PATCH_STATE.ERROR])} con error</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
};
