import { useState } from 'react';
import { generarUUID } from '../../../data/local/uuid';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BorradorRescate, borradorVacio, borradoresDeHermanos, claveHermano } from '../../../domain/models/Rescate';
import { useCasoStore } from '../../stores/useCasoStore';
import { useOnline } from '../../hooks/useOnline';
import { useRegistrarRescate } from '../../hooks/useRegistrarRescate';
import { colors } from '../../theme';
import { EncabezadoRescate } from './BarraRescate';
import { PasoConfirmar } from './PasoConfirmar';
import { PasoDatos } from './PasoDatos';
import { ElegirCantidad } from './ElegirCantidad';

type Params = { borrador?: BorradorRescate };

const LOGO = require('../../../../assets/images/logo.png');

// Flujo de 2 pasos: datos (con la foto de cada animal) -> confirmar. El borrador vive acá y se va completando.
export function NuevoRescateScreen({ route, navigation }: { route?: { params?: Params }; navigation?: any }) {
  const { bottom } = useSafeAreaInsets();
  const online = useOnline();
  const registrar = useRegistrarRescate();
  const registrarHermano = useCasoStore((s) => s.registrarRescate);
  const sincronizar = useCasoStore((s) => s.sincronizar);
  const [confirmando, setConfirmando] = useState(false);
  const [borrador, setBorrador] = useState<BorradorRescate>(route?.params?.borrador ?? borradorVacio());
  const [guardando, setGuardando] = useState(false);
  // Con un borrador ya armado (reintento o familiar) no se vuelve a preguntar.
  const [eligiendo, setEligiendo] = useState(!route?.params?.borrador);

  const actualizar = (cambios: Partial<BorradorRescate>) => setBorrador((b) => ({ ...b, ...cambios }));

  const elegir = (esCamada: boolean) => {
    actualizar(
      esCamada
        ? {
            camada: borrador.camada ?? '',
            hermanos: borrador.hermanos?.length ? borrador.hermanos : [{ id: generarUUID(), nombre: '' }],
          }
        : { camada: undefined, hermanos: undefined }
    );
    setEligiendo(false);
  };

  const guardar = async () => {
    setGuardando(true);
    try {
      // Con hermanos no se sube hasta tenerlos todos: si no, la foto o el historial de uno
      // pueden salir antes de que su caso exista en el servidor.
      const caso = await registrar.ejecutar(borrador, !online || !!borrador.hermanos?.length);
      // El principal ya está guardado: si falla un hermano no se reintenta todo, para no duplicarlo.
      const hermanos = borrador.hermanos ?? [];
      const nombres = hermanos.map((h) => h.nombre.trim());
      const fichas = Object.fromEntries(
        hermanos.map(({ id, nombre, ...ficha }) => [claveHermano(nombre), ficha])
      );
      const creados: string[] = [];
      try {
        for (const hermano of borradoresDeHermanos(caso, nombres, fichas)) {
          await registrarHermano(hermano, true);
          creados.push(hermano.nombreProvisorio);
        }
      } catch {
        // Los que faltan quedan a la vista en la pantalla de confirmación.
      }
      // Dos pasadas: si ya había una subida en curso, la segunda toma los recién creados.
      if (online && creados.length) void sincronizar().then(() => sincronizar());
      navigation?.replace?.('RescateGuardado', {
        casoId: caso.id,
        sinConexion: !online,
        hermanos: creados,
        faltaron: nombres.slice(creados.length),
      });
    } catch (e) {
      navigation?.replace?.('ErrorGuardado', { borrador, motivo: e instanceof Error ? e.message : undefined });
    } finally {
      setGuardando(false);
    }
  };

  const titulo = 'Nuevo Rescate';
  return (
    <View style={styles.screen}>
      <EncabezadoRescate
        titulo={titulo}
        onCancelar={() => navigation?.goBack?.()}
      />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 24 + bottom }}
        keyboardShouldPersistTaps="handled"
      >
        {eligiendo ? (
          <ElegirCantidad onElegir={elegir} />
        ) : !confirmando ? (
          <PasoDatos
            borrador={borrador}
            onCambio={actualizar}
            onContinuar={() => setConfirmando(true)}
            onCambiarCantidad={() => setEligiendo(true)}
          />
        ) : (
          <PasoConfirmar
            borrador={borrador}
            sinConexion={!online}
            guardando={guardando}
            onVolver={() => setConfirmando(false)}
            onGuardar={guardar}
          />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
