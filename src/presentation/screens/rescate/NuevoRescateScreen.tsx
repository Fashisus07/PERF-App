import { usePreventRemove } from '@react-navigation/native';
import { useRef, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BorradorRescate, borradorTieneDatos, borradorVacio } from '../../../domain/models/Rescate';
import { useOnline } from '../../hooks/useOnline';
import { useRegistrarRescate } from '../../hooks/useRegistrarRescate';
import { colors } from '../../theme';
import { EncabezadoRescate } from './BarraRescate';
import { PasoConfirmar } from './PasoConfirmar';
import { PasoDatos } from './PasoDatos';
import { PasoFoto } from './PasoFoto';

type Params = { borrador?: BorradorRescate; paso?: 1 | 2 | 3 };

const LOGO = require('../../../../assets/images/logo.png');

// Flujo de 3 pasos: foto -> datos -> confirmar. El borrador vive acá y se va completando.
export function NuevoRescateScreen({ route, navigation }: { route?: { params?: Params }; navigation?: any }) {
  const { bottom } = useSafeAreaInsets();
  const online = useOnline();
  const registrar = useRegistrarRescate();
  const [paso, setPaso] = useState<1 | 2 | 3>(route?.params?.paso ?? 1);
  const [borrador, setBorrador] = useState<BorradorRescate>(route?.params?.borrador ?? borradorVacio());
  const [guardando, setGuardando] = useState(false);
  // Refs para que la guarda de salida vea el valor actual aunque el evento ocurra antes del render.
  const guardandoRef = useRef(false);
  const cancelarRef = useRef(false);
  const alertaAbiertaRef = useRef(false);
  const saliendoRef = useRef(false);

  const actualizar = (cambios: Partial<BorradorRescate>) => setBorrador((b) => ({ ...b, ...cambios }));

  const confirmarDescarte = (accion: any) => {
    if (alertaAbiertaRef.current) return;
    alertaAbiertaRef.current = true;
    Alert.alert(
      '¿Descartar rescate?',
      'Vas a perder los datos que cargaste en este formulario.',
      [
        {
          text: 'Seguir completando',
          style: 'cancel',
          onPress: () => {
            alertaAbiertaRef.current = false;
          },
        },
        {
          text: 'Descartar',
          style: 'destructive',
          onPress: () => {
            alertaAbiertaRef.current = false;
            navigation?.dispatch?.(accion);
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          alertaAbiertaRef.current = false;
        },
      }
    );
  };

  // El back del sistema retrocede un paso; el botón Cancelar sale del asistente con confirmación.
  usePreventRemove(true, ({ data }) => {
    const desdeCancelar = cancelarRef.current;
    cancelarRef.current = false;

    // Salidas propias (guardado exitoso o error): dejamos pasar la acción.
    if (saliendoRef.current) {
      saliendoRef.current = false;
      navigation?.dispatch?.(data.action);
      return;
    }

    // Mientras se guarda, bloqueamos cualquier intento de salir.
    if (guardandoRef.current) return;

    if (!desdeCancelar && paso > 1) {
      setPaso((actual) => (actual > 1 ? ((actual - 1) as 1 | 2 | 3) : actual));
      return;
    }

    if (borradorTieneDatos(borrador)) {
      confirmarDescarte(data.action);
      return;
    }

    navigation?.dispatch?.(data.action);
  });

  const cancelar = () => {
    if (guardandoRef.current) return;
    cancelarRef.current = true;
    navigation?.goBack?.();
  };

  const guardar = async () => {
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const caso = await registrar.ejecutar(borrador, !online);
      saliendoRef.current = true;
      navigation?.replace?.('RescateGuardado', { casoId: caso.id, sinConexion: !online });
    } catch (e) {
      saliendoRef.current = true;
      navigation?.replace?.('ErrorGuardado', { borrador, motivo: e instanceof Error ? e.message : undefined });
    } finally {
      guardandoRef.current = false;
      setGuardando(false);
    }
  };

  const titulo = 'Nuevo Rescate';
  return (
    <View style={styles.screen}>
      <EncabezadoRescate
        titulo={titulo}
        subtitulo={paso === 1 ? 'Paso 1 de 3' : undefined}
        onCancelar={cancelar}
      />
      {paso === 1 ? (
        <PasoFoto
          onFoto={(fotoUri) => {
            actualizar({ fotoUri });
            setPaso(2);
          }}
          onOmitir={() => {
            actualizar({ fotoUri: undefined });
            setPaso(2);
          }}
        />
      ) : (
        <ScrollView
          contentContainerStyle={{ paddingBottom: 24 + bottom }}
          keyboardShouldPersistTaps="handled"
        >
          {paso === 2 ? (
            <PasoDatos
              borrador={borrador}
              onCambio={actualizar}
              onVolverAFoto={() => setPaso(1)}
              onContinuar={() => setPaso(3)}
            />
          ) : (
            <PasoConfirmar
              borrador={borrador}
              sinConexion={!online}
              guardando={guardando}
              onVolver={() => setPaso(2)}
              onGuardar={guardar}
            />
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
});
