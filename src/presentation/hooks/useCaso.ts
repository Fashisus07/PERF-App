import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Caso, EventoHistorial } from '../../domain/models/Caso';
import { useCasoStore } from '../stores/useCasoStore';

export function useCaso(id: string) {
  const casoSeleccionado = useCasoStore((s) => s.casoSeleccionado);
  const historial = useCasoStore((s) => s.historial);
  const cargarDetalleCaso = useCasoStore((s) => s.cargarDetalleCaso);
  const [cargando, setCargando] = useState(true);
  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      let activo = true;
      setCargando(true);
      cargarDetalleCaso(id).finally(() => {
        if (activo) setCargando(false);
      });
      return () => {
        activo = false;
      };
    }, [id, cargarDetalleCaso, intento])
  );

  // Permite reintentar la carga desde las pantallas de error sin salir de la ficha.
  const recargar = useCallback(() => setIntento((n) => n + 1), []);

  const caso = casoSeleccionado?.id === id ? casoSeleccionado : undefined;

  return { caso, historial, cargando, recargar };
}
