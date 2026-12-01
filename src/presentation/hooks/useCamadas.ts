import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import { casoRepository } from '../../di/container';
import { Caso } from '../../domain/models/Caso';
import { agruparCamadasYFamilias, GrupoCamada } from '../../domain/services/AgruparCamadas';
import { useCasoStore } from '../stores/useCasoStore';

/** Carga todos los casos (activos + adoptados + fallecidos) y agrupa camadas/familias. */
export function useCamadas() {
  const umbral = useCasoStore((s) => s.umbralDias);
  const [todosCasos, setTodosCasos] = useState<Caso[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);

  const cargar = useCallback(async () => {
    setError(false);
    try {
      const lista = await casoRepository.obtenerTodos();
      setTodosCasos(lista);
    } catch {
      setError(true);
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargar();
    }, [cargar])
  );

  const grupos: GrupoCamada[] = useMemo(
    () => agruparCamadasYFamilias(todosCasos, umbral),
    [todosCasos, umbral]
  );

  return { grupos, todosCasos, umbral, cargando, error, recargar: cargar };
}
