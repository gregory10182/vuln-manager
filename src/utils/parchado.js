import { OPEN_STATUSES, SEVERITY_WEIGHT, PATCH_STATE } from "../data/constants.js";

export const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const num = (n) => n.toLocaleString("es-CL");

export const equiposTexto = (n) => `${num(n)} ${n === 1 ? "equipo" : "equipos"}`;

export const formatDia = (iso) => {
  if (!iso) return "";
  const [y, m, d] = iso.substring(0, 10).split("-");
  return `${d}-${m}-${y}`;
};

const calcularEstado = ({ tomadoEn, error, lastPatched }, hoy) => {
  if (tomadoEn) return PATCH_STATE.IN_PROGRESS;
  if (error) return PATCH_STATE.ERROR;
  if (lastPatched === hoy) return PATCH_STATE.PATCHED;
  return PATCH_STATE.PENDING;
};

const extraerKbs = (nombre) => nombre.match(/KB\d+/gi) || [];

// Agrupa los equipos por producto vulnerable. Un equipo aparece una sola vez por
// producto aunque tenga varias vulnerabilidades abiertas de ese mismo producto.
export function agruparPorProducto(assets, hoy = hoyLocal()) {
  const productos = new Map();

  assets.forEach((asset) => {
    const abiertas = new Map();
    asset.vulnerabilities
      .filter((v) => OPEN_STATUSES.includes(v.status))
      .forEach((v) => abiertas.set(v.product, [...(abiertas.get(v.product) || []), v]));

    abiertas.forEach((vulns, nombre) => {
      if (!productos.has(nombre)) {
        productos.set(nombre, { nombre, kbs: new Set(), severity: null, diasAbierto: 0, equipos: [] });
      }
      const producto = productos.get(nombre);

      vulns.forEach((v) => {
        extraerKbs(v.name).forEach((kb) => producto.kbs.add(kb.toUpperCase()));
        if ((SEVERITY_WEIGHT[v.severity] || 0) > (SEVERITY_WEIGHT[producto.severity] || 0)) {
          producto.severity = v.severity;
        }
      });

      const conError = vulns.find((v) => v.error);
      const equipo = {
        id: asset.id,
        name: asset.name,
        ip: asset.ip,
        os: asset.os,
        user: asset.user,
        analyst: asset.analyst,
        diasAbierto: Math.max(0, ...vulns.map((v) => v.diasAbierto ?? 0)),
        // Si falta parchar alguna vulnerabilidad del producto, el equipo no está parchado.
        lastPatched: vulns.map((v) => v.lastPatched || "").sort()[0] || null,
        error: Boolean(conError),
        errorDescription: conError?.errorDescription || null,
        tomadoEn: asset.enCurso?.[nombre] || null,
      };
      equipo.estado = calcularEstado(equipo, hoy);

      producto.equipos.push(equipo);
      producto.diasAbierto = Math.max(producto.diasAbierto, equipo.diasAbierto);
    });
  });

  return [...productos.values()]
    .map((p) => ({ ...p, kbs: [...p.kbs], conteo: contarEstados(p.equipos) }))
    .sort(
      (a, b) =>
        Number(estaListo(a.conteo)) - Number(estaListo(b.conteo)) ||
        (SEVERITY_WEIGHT[b.severity] || 0) - (SEVERITY_WEIGHT[a.severity] || 0) ||
        b.equipos.length - a.equipos.length ||
        a.nombre.localeCompare(b.nombre)
    );
}

export function contarEstados(equipos) {
  const conteo = Object.fromEntries(Object.values(PATCH_STATE).map((e) => [e, 0]));
  equipos.forEach((e) => {
    conteo[e.estado] += 1;
  });
  return { ...conteo, total: equipos.length };
}

export const estaListo = (conteo) => conteo[PATCH_STATE.PATCHED] === conteo.total;

// Los que llevan más tiempo abiertos se copian primero.
export const porAntiguedad = (a, b) => b.diasAbierto - a.diasAbierto || a.name.localeCompare(b.name);

export const formatHora = (fecha) => {
  const d = new Date(fecha);
  const hora = d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit", hour12: false });
  if (d.toDateString() === new Date().toDateString()) return hora;
  return `${d.toLocaleDateString("es-CL", { day: "numeric", month: "short" })}, ${hora}`;
};

// Cada copia pasa sus equipos a "en curso" a la misma hora, y eso identifica el lote.
export function agruparLotes(enCurso) {
  const lotes = new Map();
  enCurso.forEach((e) => lotes.set(e.tomadoEn, (lotes.get(e.tomadoEn) || 0) + 1));
  return [...lotes]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, cantidad], i) => ({ id, cantidad, nombre: `Lote ${i + 1}, ${formatHora(id)}` }));
}

const claveDia = (d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

// Resultados registrados por día, incluidos los días sin actividad.
export function actividadPorDia(historial, dias = 14) {
  const porDia = new Map();
  for (let i = dias - 1; i >= 0; i -= 1) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() - i);
    porDia.set(claveDia(fecha), { fecha, bien: 0, error: 0 });
  }
  historial.forEach((h) => {
    const dia = porDia.get(claveDia(new Date(h.createdAt)));
    if (dia) dia[h.tipo === "parchado" ? "bien" : "error"] += h.cantidad;
  });
  return [...porDia.values()];
}

// Busca equipos por nombre, nombre con dominio o IP, sin distinguir mayúsculas.
const crearBuscador = (equipos) => {
  const porClave = new Map();
  equipos.forEach((e) => {
    [e.name, e.ip].filter(Boolean).forEach((clave) => {
      const k = clave.toLowerCase();
      if (!porClave.has(k)) porClave.set(k, []);
      porClave.get(k).push(e);
    });
  });

  return (entrada) => {
    const clave = entrada.toLowerCase();
    const encontrados = porClave.get(clave) || porClave.get(clave.split(".")[0]);
    // Una IP repetida en dos equipos es ambigua: mejor avisar que marcar el equivocado.
    return encontrados?.length === 1 ? encontrados[0] : null;
  };
};

const separar = (texto) => texto.split(/[\s,;]+/).filter(Boolean);

// Lee las listas pegadas de equipos que respondieron bien y con error. En la de errores,
// una línea con tabulación (dos columnas de una planilla) trae el equipo y su motivo.
export function interpretarResultados({ textoBien, textoError, equipos }) {
  const buscar = crearBuscador(equipos);
  const desconocidos = new Set();
  const errores = new Map();
  const bien = new Map();
  const repetidos = new Map();

  const agregarError = (entrada, mensaje) => {
    const equipo = buscar(entrada);
    if (!equipo) desconocidos.add(entrada);
    else if (!errores.get(equipo.id)) errores.set(equipo.id, mensaje);
  };

  textoError.split(/\r?\n/).forEach((linea) => {
    const [primera, ...resto] = linea.split("\t").map((c) => c.trim());
    if (resto.length > 0) {
      if (primera) agregarError(primera, resto.filter(Boolean).join(" "));
    } else {
      separar(linea).forEach((entrada) => agregarError(entrada, ""));
    }
  });

  separar(textoBien).forEach((entrada) => {
    const equipo = buscar(entrada);
    if (!equipo) desconocidos.add(entrada);
    else if (errores.has(equipo.id)) repetidos.set(equipo.id, equipo.name);
    else bien.set(equipo.id, equipo.name);
  });

  return {
    bien: [...bien.keys()],
    errores: [...errores].map(([equipoId, mensaje]) => ({ equipoId, mensaje })),
    desconocidos: [...desconocidos],
    repetidos: [...repetidos.values()],
  };
}

// Combina las listas pegadas con lo marcado a mano; la marca manual manda.
// "resto" indica qué hacer con los que siguen en curso: "" nada, "todos" o el id de un lote.
export function combinarResultados({ leido, marcas, motivo, resto, enCurso }) {
  const resultados = new Map();
  leido.bien.forEach((id) => resultados.set(id, { ok: true, mensaje: "" }));
  leido.errores.forEach((e) =>
    resultados.set(e.equipoId, { ok: false, mensaje: e.mensaje || motivo.trim() })
  );
  enCurso.forEach(({ id, tomadoEn }) => {
    if (marcas[id]) {
      const mensaje = marcas[id].ok ? "" : marcas[id].mensaje || motivo.trim();
      resultados.set(id, { ok: marcas[id].ok, mensaje });
    } else if (!resultados.has(id) && (resto === "todos" || resto === tomadoEn)) {
      resultados.set(id, { ok: true, mensaje: "" });
    }
  });
  return resultados;
}
