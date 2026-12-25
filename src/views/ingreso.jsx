export const Ingreso = ({ onEntrar, analistas, cargando, error }) => (
  <main className="min-h-screen bg-petroleo px-4 py-12 text-white sm:py-24">
    <div className="mx-auto max-w-3xl">
      <p className="text-lg font-bold">SecAssets</p>
      <h1 className="mt-10 text-4xl font-bold sm:text-5xl">¿Quién está parchando?</h1>

      {cargando && <p className="mt-10 text-lg">Buscando analistas…</p>}
      {error && (
        <div className="mt-10 border-l-4 border-curso pl-4 text-lg">
          <p>{error}</p>
          <button onClick={() => window.location.reload()} className="mt-2 font-semibold underline underline-offset-4">
            Volver a intentar
          </button>
        </div>
      )}
      {!cargando && !error && analistas.length === 0 && (
        <p className="mt-10 text-lg">Todavía no hay analistas en la base de datos.</p>
      )}

      <ul className="mt-10 grid border-t border-white/30 sm:grid-cols-2 sm:gap-x-10">
        {analistas.map((a) => (
          <li key={a.id} className="border-b border-white/30">
            <button
              onClick={() => onEntrar({ id: a.id, name: a.name, role: "Analyst" })}
              className="w-full px-2 py-4 text-left text-xl font-medium hover:bg-white hover:text-petroleo"
            >
              {a.name}
            </button>
          </li>
        ))}
      </ul>

      <button
        onClick={() => onEntrar({ name: "Administrador", role: "Admin" })}
        className="mt-10 font-medium underline underline-offset-4"
      >
        Entrar como administrador
      </button>
    </div>
  </main>
);
