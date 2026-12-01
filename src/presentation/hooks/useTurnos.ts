import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  casoRepository,
  turnoRepository,
  recordatorioService,
  listarTurnosUseCase,
  agendarTurnoUseCase,
} from '../../di/container';
import { Caso } from '../../domain/models/Caso';
import { Clinica, Turno } from '../../domain/models/Turno';
import { CancelarTurno } from '../../domain/usecases/CancelarTurno';

export const cancelarTurno = new CancelarTurno(turnoRepository, recordatorioService);
export const listarTurnos = listarTurnosUseCase;
export const agendarTurno = agendarTurnoUseCase;
export const obtenerClinicas = () => turnoRepository.obtenerClinicas();

// Agenda: turnos próximos + los casos para mostrar nombre y foto de cada uno.
export function useTurnos() {
  const [turnos, setTurnos] = useState<Turno[]>([]);
  const [clinicas, setClinicas] = useState<Clinica[]>([]);
  const [casosPorId, setCasosPorId] = useState<Record<string, Caso>>({});
  const [cargando, setCargando] = useState(true);

  const cargar = useCallback(() => {
    Promise.all([listarTurnos.ejecutar(), casoRepository.obtenerActivos()])
      .then(([r, lista]) => {
        setTurnos(r.turnos);
        setClinicas(r.clinicas);
        setCasosPorId(Object.fromEntries(lista.map((c) => [c.id, c])));
      })
      .catch(() => {})
      .finally(() => setCargando(false));
  }, []);

  useFocusEffect(cargar);

  return { turnos, clinicas, casosPorId, cargando, recargar: cargar };
}

// Un turno recién agendado con su clínica y su caso (para la pantalla de confirmación).
export function useTurnoCompleto(turnoId: string) {
  const [datos, setDatos] = useState<{ turno: Turno; clinica: Clinica; caso: Caso } | null>(null);
  const [cargando, setCargando] = useState(!!turnoId);
  const [intento, setIntento] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!turnoId) {
        setDatos(null);
        setCargando(false);
        return;
      }

      let activo = true;
      setCargando(true);

      const cargar = async () => {
        try {
          const [turnos, clinicas] = await Promise.all([
            turnoRepository.obtenerTurnos(),
            turnoRepository.obtenerClinicas(),
          ]);
          if (!activo) return;

          const turno = turnos.find((t) => t.id === turnoId);
          const clinica = clinicas.find(
            (c) => c.id === (turno?.centroVeterinarioId || (turno as any)?.clinicaId)
          );
          // obtenerPorId incluye casos archivados, para que la confirmación no quede vacía.
          const caso = turno ? await casoRepository.obtenerPorId(turno.casoId) : undefined;
          if (!activo) return;

          setDatos(turno && clinica && caso ? { turno, clinica, caso } : null);
        } catch {
          if (activo) setDatos(null);
        } finally {
          if (activo) setCargando(false);
        }
      };

      cargar();

      return () => {
        activo = false;
      };
    }, [turnoId, intento])
  );

  const recargar = useCallback(() => setIntento((n) => n + 1), []);

  return { datos, cargando, recargar };
}
