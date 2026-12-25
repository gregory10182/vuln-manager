export const VULN_STATUS = {
  NEW: "New",
  ACTIVE: "Active",
  RESURFACED: "Resurfaced",
  FIXED: "Fixed",
  CLOSED: "Closed",
  UNKNOWN: "Unknown",
};

export const VULN_SEVERITY = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const SEVERITY_WEIGHT = {
  Critical: 35,
  High: 20,
  Medium: 10,
  Low: 2,
};

export const MAX_RISK_SCORE = 100;

export const OPEN_STATUSES = [
  VULN_STATUS.NEW,
  VULN_STATUS.ACTIVE,
  VULN_STATUS.RESURFACED,
];

export const CLOSED_STATUSES = [
  VULN_STATUS.FIXED,
  VULN_STATUS.CLOSED,
];

export const PATCH_STATE = {
  PENDING: "pendiente",
  IN_PROGRESS: "enCurso",
  ERROR: "error",
  PATCHED: "parchado",
};

export const MOTIVOS_ERROR = [
  "Equipo apagado o sin conexión",
  "Acceso denegado",
  "Falló la instalación",
  "Sin espacio en disco",
  "Requiere reinicio",
];

export const SEVERITY_LABEL = {
  Critical: "Crítica",
  High: "Alta",
  Medium: "Media",
  Low: "Baja",
};

export const STATUS_LABEL = {
  New: "Nueva",
  Active: "Activa",
  Resurfaced: "Reapareció",
  Fixed: "Corregida",
  Closed: "Cerrada",
};

// Orden en que avanza un equipo durante el día.
export const ETAPAS = [
  { estado: PATCH_STATE.PENDING, label: "Pendientes", color: "bg-pendiente" },
  { estado: PATCH_STATE.IN_PROGRESS, label: "En curso", color: "bg-curso" },
  { estado: PATCH_STATE.ERROR, label: "Con error", color: "bg-fallo" },
  { estado: PATCH_STATE.PATCHED, label: "Bien hoy", color: "bg-bien" },
];

export const FORMATOS_COPIA = [
  { id: "nombre", label: "Nombres", valor: (e) => e.name },
  { id: "ip", label: "IP", valor: (e) => e.ip },
  { id: "ambos", label: "Nombre e IP", valor: (e) => `${e.name}\t${e.ip}` },
];

export const TAMANOS_LOTE = [0, 50, 100, 250, 500, 1000];

export const FILAS_POR_PAGINA = 100;
