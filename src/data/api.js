import axios from "axios";

const apiUrl = import.meta.env.VITE_API_URIAPI;

const getEquiposAnalista = async (analistaId, signal) => {
  const response = await axios.get(apiUrl + "equipos/analista/" + analistaId, { signal });
  return response.data;
};

const getEquipos = async (signal) => {
  const response = await axios.get(apiUrl + "equipos", { signal });
  return response.data;
};

const getAnalistas = async (signal) => {
  const response = await axios.get(apiUrl + "analistas", { signal });
  return response.data;
};

const getHistorial = async (analistaId, signal) => {
  const params = analistaId ? `?analistaId=${analistaId}` : "";
  const response = await axios.get(apiUrl + "historial" + params, { signal });
  return response.data;
};

const tomarEquipos = async ({ producto, analistaId, equipoIds }) => {
  const response = await axios.post(apiUrl + "parchado/tomar", { producto, analistaId, equipoIds });
  return response.data;
};

const devolverEquipos = async ({ producto, analistaId, equipoIds }) => {
  const response = await axios.post(apiUrl + "parchado/devolver", { producto, analistaId, equipoIds });
  return response.data;
};

const registrarResultados = async ({ producto, analistaId, exitosos, errores, fechaParchado }) => {
  const response = await axios.post(apiUrl + "parchado/resultados", {
    producto,
    analistaId,
    exitosos,
    errores,
    fechaParchado,
  });
  return response.data;
};

export default {
  getEquipos,
  getEquiposAnalista,
  getAnalistas,
  getHistorial,
  tomarEquipos,
  devolverEquipos,
  registrarResultados,
};
