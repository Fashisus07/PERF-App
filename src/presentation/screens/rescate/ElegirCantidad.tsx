import { MaterialIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';

const OPCIONES = [
  {
    camada: false,
    icono: 'pets',
    titulo: 'Un solo animal',
    detalle: 'Registro independiente con su propia ficha.',
  },
  {
    camada: true,
    icono: 'group',
    titulo: 'Más de un animal (camada o familia)',
    detalle: 'Hermanos, crías con mamá y/o papá. Cada uno tiene su propia ficha e informe.',
  },
] as const;

/** Primera pregunta de un rescate nuevo antes del Paso 1 (Foto). */
export function ElegirCantidad({ onElegir }: { onElegir: (camada: boolean) => void }) {
  return (
    <View style={styles.caja}>
      <Text style={styles.pregunta}>¿Cuántos animales rescataste?</Text>
      {OPCIONES.map((o) => (
        <Pressable key={o.titulo} style={styles.opcion} onPress={() => onElegir(o.camada)} accessibilityRole="button">
          <MaterialIcons name={o.icono} size={32} color={colors.primary} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={styles.titulo}>{o.titulo}</Text>
            <Text style={styles.detalle}>{o.detalle}</Text>
          </View>
          <MaterialIcons name="chevron-right" size={24} color={colors.primary} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  caja: { padding: 16, gap: 12 },
  pregunta: { fontFamily: fonts.bold, fontSize: 20, color: colors.text, marginBottom: 4 },
  opcion: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 96, padding: 16, borderRadius: 16, backgroundColor: colors.surface },
  titulo: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  detalle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
});
