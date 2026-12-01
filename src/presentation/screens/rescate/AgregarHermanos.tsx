import { MaterialIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Caso } from '../../../domain/models/Caso';
import { borradoresDeHermanos, separarNombres } from '../../../domain/models/Rescate';
import { useCasoStore } from '../../stores/useCasoStore';
import { colors, fonts } from '../../theme';

/** Carga varios hermanos de una vez: solo se escriben los nombres. Cada uno queda como caso propio. */
export function AgregarHermanos({ caso }: { caso: Caso }) {
  const registrarRescate = useCasoStore((s) => s.registrarRescate);
  const sincronizar = useCasoStore((s) => s.sincronizar);
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [creando, setCreando] = useState(false);
  const [creados, setCreados] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const nombres = separarNombres(texto);

  const crear = async () => {
    if (!nombres.length || creando) return;
    setCreando(true);
    setError(null);
    const listos: string[] = [];
    try {
      for (const borrador of borradoresDeHermanos(caso, nombres)) {
        // Se guardan sin subir uno por uno; la subida va junta al final.
        await registrarRescate(borrador, true);
        listos.push(borrador.nombreProvisorio);
      }
      setTexto('');
    } catch (e: any) {
      // Quedan en el campo solo los que faltan, para reintentar sin duplicar.
      setTexto(nombres.slice(listos.length).join(', '));
      setError(e?.message || 'No se pudieron crear todos');
    } finally {
      setCreados((previos) => [...previos, ...listos]);
      setCreando(false);
    }
    // Dos pasadas: si ya había una subida en curso, la segunda toma los recién creados.
    void sincronizar().then(() => sincronizar());
  };

  if (!abierto) {
    return (
      <Pressable style={styles.boton} onPress={() => setAbierto(true)} accessibilityRole="button">
        <MaterialIcons name="group-add" size={18} color={colors.primary} />
        <Text style={styles.botonText}>Agregar hermanos de {caso.nombreProvisorio}</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.caja}>
      <Text style={styles.titulo}>Hermanos de {caso.nombreProvisorio}</Text>
      <Text style={styles.ayuda}>
        Escribí los nombres separados por coma. Se copian el lugar, el tránsito, el coordinador, la historia y la edad.
      </Text>
      <TextInput
        style={styles.input}
        value={texto}
        onChangeText={setTexto}
        placeholder="Ej: Lolo, Coco, Nube"
        placeholderTextColor={colors.placeholder}
        autoCapitalize="words"
        autoFocus
      />
      <Pressable
        style={[styles.crear, (!nombres.length || creando) && { opacity: 0.5 }]}
        onPress={crear}
        disabled={!nombres.length || creando}
        accessibilityRole="button"
      >
        {creando ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.crearText}>
            {nombres.length > 1 ? `Crear ${nombres.length} hermanos` : 'Crear hermano'}
          </Text>
        )}
      </Pressable>
      {creados.length > 0 && <Text style={styles.ayuda}>Ya creados: {creados.join(', ')}</Text>}
      {!!error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  boton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, paddingHorizontal: 14, borderRadius: 9999, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.primary },
  botonText: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary, flexShrink: 1, textAlign: 'center' },
  caja: { gap: 8, padding: 14, borderRadius: 14, backgroundColor: colors.surfaceCard },
  titulo: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  ayuda: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.surfaceChip, fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  crear: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 9999, backgroundColor: colors.primary },
  crearText: { fontFamily: fonts.bold, fontSize: 14, color: '#fff' },
  error: { fontFamily: fonts.semibold, fontSize: 13, color: colors.urgente },
});
