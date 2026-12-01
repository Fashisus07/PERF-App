import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { generarUUID } from '../../../data/local/uuid';
import { Caso } from '../../../domain/models/Caso';
import { camadasConNombre, nombreDeCamada } from '../../../domain/models/Rescate';
import { useCasoStore } from '../../stores/useCasoStore';
import { colors, fonts } from '../../theme';

/** Suma a una camada existente un animal que se cargó solo. Su ficha sigue siendo la misma. */
export function AgregarACamada({ caso, casosDisponibles }: { caso: Caso; casosDisponibles?: Caso[] }) {
  const casosActivos = useCasoStore((s) => s.casos);
  const guardarRelacion = useCasoStore((s) => s.guardarRelacion);
  const sincronizar = useCasoStore((s) => s.sincronizar);
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const camadas = camadasConNombre(casosDisponibles ?? casosActivos);

  if (nombreDeCamada(caso) || !camadas.length) return null;

  const agregar = async (camada: string) => {
    if (guardando) return;
    setGuardando(true);
    setError(null);
    try {
      await guardarRelacion({
        id: generarUUID(),
        casoOrigenId: caso.id,
        tipoRelacion: 'CAMADA_DE',
        casoDestinoId: null,
        nombreDestino: camada,
        updatedAt: Date.now(),
      });
      void sincronizar();
    } catch (e: any) {
      setError(e?.message || 'No se pudo agregar a la camada');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <Pressable style={styles.boton} onPress={() => setAbierto(!abierto)} accessibilityRole="button">
        <MaterialIcons name="group-add" size={18} color={colors.primary} />
        <Text style={styles.botonTexto}>Agregar a una camada</Text>
      </Pressable>
      {abierto &&
        camadas.map((camada) => (
          <Pressable
            key={camada}
            style={[styles.opcion, guardando && { opacity: 0.5 }]}
            onPress={() => agregar(camada)}
            disabled={guardando}
            accessibilityRole="button"
          >
            <Text style={styles.opcionTexto}>{camada}</Text>
          </Pressable>
        ))}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  boton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 9999, borderWidth: 1, borderColor: colors.primary },
  botonTexto: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  opcion: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.surfaceChip },
  opcionTexto: { fontFamily: fonts.semibold, fontSize: 14, color: colors.text },
  error: { fontFamily: fonts.semibold, fontSize: 13, color: colors.urgente },
});
