import { useState, useCallback, useRef } from "react";

export function useNotification() {
  const [notification, setNotification] = useState({
    message: null,
    type: "success",
  });
  const timerRef = useRef(null);

  const showNotification = useCallback(({ message, type, accion = null }) => {
    if (timerRef.current) clearTimeout(timerRef.current);

    setNotification({ message, type, accion });
    timerRef.current = setTimeout(() => {
      setNotification({ message: null, type });
      // Con una acción disponible (Deshacer) se da más tiempo para usarla.
    }, accion ? 10000 : 4000);
  }, []);

  const clearNotification = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setNotification({ message: null, type: "success" });
  }, []);

  return { notification, showNotification, clearNotification };
}
