import AsyncStorage from '@react-native-async-storage/async-storage';
import { CommonActions, StackActions, usePreventRemove } from '@react-navigation/native';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { generarUUID } from '../../../data/local/uuid';
import {
  BorradorRescate,
  borradorTieneDatos,
  borradorVacio,
  borradoresDeHermanos,
  claveHermano,
  construirRelacionesGrupo,
  MiembroGuardado,
} from '../../../domain/models/Rescate';
import { useOnline } from '../../hooks/useOnline';
import { useRegistrarRescate } from '../../hooks/useRegistrarRescate';
import { useCasoStore } from '../../stores/useCasoStore';
import { colors, fonts } from '../../theme';
import { EncabezadoRescate } from './BarraRescate';
import { ElegirCantidad } from './ElegirCantidad';
import { PasoConfirmar } from './PasoConfirmar';
import { PasoDatos } from './PasoDatos';
import { PasoFoto } from './PasoFoto';

type Params = { borrador?: BorradorRescate; paso?: 1 | 2 | 3 };

const CLAVE_BORRADOR_RESCATE = '@perf_borrador_nuevo_rescate';

function limpiarBorradorGuardado(): void {
  AsyncStorage.removeItem(CLAVE_BORRADOR_RESCATE).catch(() => {});
}

// Flujo de 3 pasos: foto -> datos -> confirmar. En rescate múltiple pregunta primero cantidad.
export function NuevoRescateScreen({ route, navigation }: { route?: { params?: Params }; navigation?: any }) {
  const { bottom } = useSafeAreaInsets();
  const online = useOnline();
  const registrar = useRegistrarRescate();
  const registrarHermano = useCasoStore((s) => s.registrarRescate);
  const guardarRelacion = useCasoStore((s) => s.guardarRelacion);
  const sincronizar = useCasoStore((s) => s.sincronizar);
  const tieneBorradorInicial = !!route?.params?.borrador;
  // Con un borrador ya armado (reintento o familiar) no se vuelve a preguntar cantidad.
  const [eligiendo, setEligiendo] = useState(!tieneBorradorInicial);
  const [paso, setPaso] = useState<1 | 2 | 3>(route?.params?.paso ?? 1);
  const [borrador, setBorrador] = useState<BorradorRescate>(route?.params?.borrador ?? borradorVacio());
  const [guardando, setGuardando] = useState(false);
  const [accionSalida, setAccionSalida] = useState<any>(null);
  const [accionPendienteDescarte, setAccionPendienteDescarte] = useState<any>(null);
  const guardandoRef = useRef(false);
  const interactuoRef = useRef(false);
  const hidratadoRef = useRef(tieneBorradorInicial);

  useEffect(() => {
    if (tieneBorradorInicial) return;
    AsyncStorage.getItem(CLAVE_BORRADOR_RESCATE)
      .then((raw) => {
        if (!raw || interactuoRef.current) return;
        const guardado = JSON.parse(raw) as {
          borrador?: BorradorRescate;
          paso?: 1 | 2 | 3;
          eligiendo?: boolean;
        };
        if (guardado?.borrador && (borradorTieneDatos(guardado.borrador) || (guardado.paso ?? 1) > 1)) {
          setBorrador(guardado.borrador);
          if (guardado.paso) setPaso(guardado.paso);
          if (typeof guardado.eligiendo === 'boolean') setEligiendo(guardado.eligiendo);
        }
      })
      .catch(() => {})
      .finally(() => {
        hidratadoRef.current = true;
      });
  }, [tieneBorradorInicial]);

  useEffect(() => {
    if (tieneBorradorInicial || !hidratadoRef.current || accionSalida) return;
    if (borradorTieneDatos(borrador) || paso > 1) {
      AsyncStorage.setItem(
        CLAVE_BORRADOR_RESCATE,
        JSON.stringify({ borrador, paso, eligiendo })
      ).catch(() => {});
    } else {
      limpiarBorradorGuardado();
    }
  }, [borrador, paso, eligiendo, tieneBorradorInicial, accionSalida]);

  useEffect(() => {
    if (!accionSalida) return;
    navigation?.dispatch?.(accionSalida);
  }, [accionSalida, navigation]);

  const actualizar = (cambios: Partial<BorradorRescate>) => {
    interactuoRef.current = true;
    setBorrador((b) => ({ ...b, ...cambios }));
  };

  const elegir = (esCamada: boolean) => {
    interactuoRef.current = true;
    actualizar(
      esCamada
        ? {
            camada: borrador.camada ?? '',
            rolEnCamada: borrador.rolEnCamada ?? 'HERMANO',
            hermanos: borrador.hermanos?.length ? borrador.hermanos : [{ id: generarUUID(), nombre: '', rolEnCamada: 'HERMANO' }],
          }
        : { camada: undefined, rolEnCamada: undefined, hermanos: undefined }
    );
    setEligiendo(false);
    setPaso(1);
  };

  const salirConAccion = (accion: any) => {
    limpiarBorradorGuardado();
    setAccionPendienteDescarte(null);
    setAccionSalida(accion);
  };

  // El back del sistema retrocede un paso; una vez habilitada `accionSalida`, usePreventRemove deja pasar la salida sin bloquearla.
  usePreventRemove(!accionSalida, ({ data }) => {
    if (guardandoRef.current) return;

    if (!eligiendo) {
      if (paso > 1) {
        setPaso((actual) => (actual > 1 ? ((actual - 1) as 1 | 2 | 3) : actual));
        return;
      }
      if (!tieneBorradorInicial) {
        setEligiendo(true);
        return;
      }
    }

    if (borradorTieneDatos(borrador)) {
      setAccionPendienteDescarte(data.action);
      return;
    }

    salirConAccion(data.action);
  });

  const cancelar = () => {
    if (guardandoRef.current) return;
    const accion = navigation?.canGoBack?.()
      ? CommonActions.goBack()
      : CommonActions.reset({ index: 0, routes: [{ name: 'Main' }] });

    if (borradorTieneDatos(borrador)) {
      setAccionPendienteDescarte(accion);
      return;
    }

    salirConAccion(accion);
  };

  const guardar = async () => {
    guardandoRef.current = true;
    setGuardando(true);
    try {
      const hermanos = borrador.hermanos ?? [];
      // Con varios animales se guarda primero todo en local antes de subir para evitar referencias incompletas.
      const caso = await registrar.ejecutar(borrador, !online || !!hermanos.length);
      const miembros: MiembroGuardado[] = [
        { casoId: caso.id, nombre: caso.nombreProvisorio, rol: borrador.rolEnCamada ?? 'HERMANO' },
      ];
      const nombres = hermanos.map((h) => h.nombre.trim());
      const fichas = Object.fromEntries(
        hermanos.map(({ id, nombre, ...ficha }) => [claveHermano(nombre), ficha])
      );
      const creados: string[] = [];
      try {
        for (const hermano of borradoresDeHermanos(caso, nombres, fichas, false)) {
          const guardado = await registrarHermano(hermano, true);
          creados.push(guardado.nombreProvisorio);
          miembros.push({
            casoId: guardado.id,
            nombre: guardado.nombreProvisorio,
            rol: hermano.rolEnCamada ?? 'HERMANO',
          });
        }
        if (miembros.length > 1) {
          for (const rel of construirRelacionesGrupo(miembros, generarUUID)) {
            await guardarRelacion(rel);
          }
        }
      } catch {
        // Los que faltan quedan a la vista en la pantalla de confirmación.
      }
      if (online && creados.length) void sincronizar().then(() => sincronizar());
      limpiarBorradorGuardado();
      setAccionSalida(
        StackActions.replace('RescateGuardado', {
          casoId: caso.id,
          sinConexion: !online,
          hermanos: creados,
          faltaron: nombres.slice(creados.length),
        })
      );
    } catch (e) {
      setAccionSalida(
        StackActions.replace('ErrorGuardado', {
          borrador,
          motivo: e instanceof Error ? e.message : undefined,
        })
      );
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
        subtitulo={!eligiendo && paso === 1 ? 'Paso 1 de 3' : undefined}
        onCancelar={cancelar}
      />
      {eligiendo ? (
        <ScrollView contentContainerStyle={{ paddingBottom: 24 + bottom }}>
          <ElegirCantidad onElegir={elegir} />
        </ScrollView>
      ) : paso === 1 ? (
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
              onVolverAFoto={() => {
                interactuoRef.current = true;
                setPaso(1);
              }}
              onContinuar={() => {
                interactuoRef.current = true;
                setPaso(3);
              }}
              onCambiarCantidad={() => {
                interactuoRef.current = true;
                setEligiendo(true);
              }}
            />
          ) : (
            <PasoConfirmar
              borrador={borrador}
              sinConexion={!online}
              guardando={guardando}
              onVolver={() => {
                interactuoRef.current = true;
                setPaso(2);
              }}
              onGuardar={guardar}
            />
          )}
        </ScrollView>
      )}

      <Modal
        visible={!!accionPendienteDescarte}
        transparent
        animationType="fade"
        onRequestClose={() => setAccionPendienteDescarte(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitulo}>¿Descartar rescate?</Text>
            <Text style={styles.modalTexto}>
              Vas a perder los datos que cargaste en este formulario.
            </Text>
            <View style={styles.modalBotones}>
              <Pressable
                style={styles.modalBtnSecundario}
                onPress={() => setAccionPendienteDescarte(null)}
                accessibilityRole="button"
              >
                <Text style={styles.modalBtnSecundarioText}>Seguir completando</Text>
              </Pressable>
              <Pressable
                style={styles.modalBtnDescartar}
                onPress={() => salirConAccion(accionPendienteDescarte)}
                accessibilityRole="button"
              >
                <Text style={styles.modalBtnDescartarText}>Descartar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    gap: 12,
  },
  modalTitulo: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  modalTexto: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  modalBotones: { flexDirection: 'row', gap: 10, marginTop: 6 },
  modalBtnSecundario: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  modalBtnSecundarioText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  modalBtnDescartar: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: colors.urgente,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  modalBtnDescartarText: { fontFamily: fonts.bold, fontSize: 13, color: '#fff' },
});
