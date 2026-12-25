const enlaces = [
  { seccion: "hoy", label: "Hoy" },
  { seccion: "equipos", label: "Equipos" },
  { seccion: "historial", label: "Historial" },
  { seccion: "analistas", label: "Analistas", soloAdmin: true },
];

export const Encabezado = ({ usuario, isAnalyst, seccion, onNavegar, onSalir }) => (
  <header className="bg-petroleo text-white">
    <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 px-4 md:px-8">
      <span className="py-4 text-lg font-bold">SecAssets</span>
      <nav aria-label="Principal" className="order-last -mx-3 flex w-full overflow-x-auto sm:order-none sm:mx-0 sm:w-auto">
        {enlaces
          .filter((e) => !e.soloAdmin || !isAnalyst)
          .map((e) => {
            const activo = seccion === e.seccion || (e.seccion === "hoy" && seccion === "parchado");
            return (
              <button
                key={e.seccion}
                onClick={() => onNavegar(e.seccion)}
                aria-current={activo ? "page" : undefined}
                className={`border-b-4 px-3 pb-3 pt-4 font-medium ${
                  activo ? "border-curso" : "border-transparent text-white/80 hover:text-white"
                }`}
              >
                {e.label}
              </button>
            );
          })}
      </nav>
      <div className="ml-auto flex items-center gap-4">
        <span className="font-medium">{usuario.name}</span>
        <button onClick={onSalir} className="text-white/80 underline underline-offset-4 hover:text-white">
          Salir
        </button>
      </div>
    </div>
  </header>
);
