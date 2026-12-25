import { useEffect, useMemo, useState } from "react";
import { Aviso } from "./components/Aviso.jsx";
import { Encabezado } from "./components/Encabezado.jsx";
import { Ingreso } from "./views/ingreso.jsx";
import { Mesa } from "./views/mesa.jsx";
import { Equipos } from "./views/equipos.jsx";
import { Equipo } from "./views/equipo.jsx";
import { Historial } from "./views/historial.jsx";
import { Analistas } from "./views/analistas.jsx";
import { useNotification } from "./hooks/useNotification.js";
import { useAssets } from "./hooks/useAssets.js";
import { useFilters } from "./hooks/useFilters.js";
import { irA, useRuta } from "./hooks/useRuta.js";
import { OPEN_STATUSES } from "./data/constants.js";
import { agruparPorProducto, equiposTexto } from "./utils/parchado.js";
import api from "./data/api.js";

const DIAS_LIMITE_CRITICAS = 30;

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [analystsList, setAnalystsList] = useState([]);
  const [analystsLoading, setAnalystsLoading] = useState(true);
  const [analystsError, setAnalystsError] = useState(null);

  // Equipos elegidos en Equipos para ver solo sus parches.
  const [alcance, setAlcance] = useState(null);
  const [analista, setAnalista] = useState("");
  // Resultados a medio registrar por producto; se conservan al cambiar de pantalla.
  const [borradores, setBorradores] = useState({});

  const { seccion, detalle } = useRuta();
  const { notification, showNotification, clearNotification } = useNotification();
  const { assets, isLoading, error, updatedAt, refetch } = useAssets(currentUser);
  const { equipos, filtros, cambiarFiltro, limpiarFiltros } = useFilters(assets);

  const isAnalyst = currentUser?.role === "Analyst";
  const nombresAnalistas = useMemo(() => analystsList.map((a) => a.name), [analystsList]);

  const assetsVisibles = useMemo(
    () => assets.filter((a) => (!alcance || alcance.has(a.id)) && (!analista || a.analyst === analista)),
    [assets, alcance, analista]
  );
  const productos = useMemo(() => agruparPorProducto(assetsVisibles), [assetsVisibles]);
  const criticasAtrasadas = useMemo(
    () =>
      assetsVisibles
        .flatMap((a) => a.vulnerabilities)
        .filter(
          (v) =>
            v.severity === "Critical" &&
            OPEN_STATUSES.includes(v.status) &&
            v.diasAbierto > DIAS_LIMITE_CRITICAS
        ).length,
    [assetsVisibles]
  );

  useEffect(() => {
    const controller = new AbortController();
    api
      .getAnalistas(controller.signal)
      .then((lista) => {
        setAnalystsList(lista);
        setAnalystsLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setAnalystsError("No hay conexión con el servidor. Revisa que esté encendido.");
        setAnalystsLoading(false);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [seccion, detalle]);

  const salir = () => {
    setCurrentUser(null);
    setAlcance(null);
    setAnalista("");
    setBorradores({});
    limpiarFiltros();
    clearNotification();
    irA("hoy");
  };

  const verParches = (ids) => {
    setAlcance(new Set(ids));
    setAnalista("");
    irA("hoy");
  };

  const actualizar = async () => {
    const ok = await refetch();
    showNotification(
      ok
        ? { message: "Datos actualizados", type: "success" }
        : { message: "Sin conexión con el servidor. Ves los últimos datos leídos.", type: "error" }
    );
  };

  if (!currentUser) {
    return (
      <Ingreso onEntrar={setCurrentUser} analistas={analystsList} cargando={analystsLoading} error={analystsError} />
    );
  }

  const enMesa = !["equipos", "historial"].includes(seccion) && !(seccion === "analistas" && !isAnalyst);

  const contenido = () => {
    if (isLoading) return <p className="text-lg">Leyendo equipos…</p>;
    if (error && assets.length === 0) {
      return (
        <div className="text-lg">
          <h1 className="text-3xl font-bold">No hay conexión con el servidor</h1>
          <p className="mt-2">Revisa que esté encendido y vuelve a intentar.</p>
          <button onClick={actualizar} className="boton-principal mt-6">
            Volver a intentar
          </button>
        </div>
      );
    }
    if (seccion === "equipos" && detalle) {
      return (
        <Equipo
          equipo={assets.find((a) => String(a.id) === detalle)}
          onVolver={() => irA("equipos")}
          onParchar={verParches}
        />
      );
    }
    if (seccion === "equipos") {
      return (
        <Equipos
          equipos={equipos}
          filtros={filtros}
          cambiarFiltro={cambiarFiltro}
          limpiarFiltros={limpiarFiltros}
          isAnalyst={isAnalyst}
          analistas={nombresAnalistas}
          onAbrir={(id) => irA("equipos", id)}
          onParchar={verParches}
          avisar={showNotification}
        />
      );
    }
    if (seccion === "historial") {
      return <Historial analistaId={isAnalyst ? currentUser.id : null} avisar={showNotification} />;
    }
    if (seccion === "analistas" && !isAnalyst) {
      return (
        <Analistas
          nombres={nombresAnalistas}
          assets={assets}
          onAbrir={(nombre) => {
            setAlcance(null);
            setAnalista(nombre);
            irA("hoy");
          }}
        />
      );
    }
    return null;
  };

  const sinDatos = isLoading || (error && assets.length === 0);

  return (
    <div className={`flex min-h-screen flex-col ${enMesa ? "lg:h-screen" : ""}`}>
      <Encabezado
        usuario={currentUser}
        isAnalyst={isAnalyst}
        seccion={enMesa ? "hoy" : seccion}
        onNavegar={(s) => irA(s)}
        onSalir={salir}
      />
      {alcance && enMesa && (
        <p className="shrink-0 bg-curso-claro px-4 py-2 lg:px-6">
          Solo ves los parches de {equiposTexto(alcance.size)} que elegiste.{" "}
          <button onClick={() => setAlcance(null)} className="enlace">
            Ver todos
          </button>
        </p>
      )}
      {enMesa && !sinDatos ? (
        <Mesa
          productos={productos}
          atrasadas={criticasAtrasadas}
          currentUser={currentUser}
          isAnalyst={isAnalyst}
          analistas={nombresAnalistas}
          analista={analista}
          onAnalista={setAnalista}
          updatedAt={updatedAt}
          onRecargar={refetch}
          avisar={showNotification}
          elegido={detalle}
          onElegir={(nombre) => (nombre ? irA("hoy", nombre) : irA("hoy"))}
          borradores={borradores}
          setBorradores={setBorradores}
        />
      ) : (
        <main className="w-full px-4 pb-24 pt-6 lg:px-6">{contenido()}</main>
      )}
      <Aviso {...notification} onClose={clearNotification} />
    </div>
  );
}
