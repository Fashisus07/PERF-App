import { MaterialIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { ReactNode, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../theme';

type Props = {
  uri?: string | null;
  onCambio: (uri: string | null) => void;
  etiqueta?: string;
  /** Lo que va al lado del cuadro (el campo del nombre). */
  children?: ReactNode;
};

/** Un cuadro por animal: al tocarlo se elige cámara, galería o quitar la foto. */
export function FotoAnimal({ uri, onCambio, etiqueta = 'del animal', children }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const tomar = async (origen: 'camara' | 'galeria') => {
    setAviso(null);
    setAbierto(false);
    try {
      if (origen === 'camara') {
        const { granted } = await ImagePicker.requestCameraPermissionsAsync();
        if (!granted) {
          setAviso('Habilitá el permiso de cámara en los ajustes del teléfono, o elegí de la galería.');
          return;
        }
      }
      const abrir = origen === 'camara' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
      const r = await abrir({ mediaTypes: ['images'], quality: 0.7 });
      if (!r.canceled && r.assets[0]) onCambio(r.assets[0].uri);
    } catch {
      setAviso(origen === 'camara' ? 'No se pudo abrir la cámara.' : 'No se pudo abrir la galería.');
    }
  };

  return (
    <View style={{ gap: 8 }}>
      <View style={styles.fila}>
        <Pressable
          onPress={() => setAbierto((a) => !a)}
          accessibilityRole="button"
          accessibilityLabel={`${uri ? 'Cambiar' : 'Agregar'} foto ${etiqueta}`}
        >
          {uri ? (
            <Image source={{ uri }} style={styles.foto} />
          ) : (
            <View style={[styles.foto, styles.vacia]}>
              <MaterialIcons name="add-a-photo" size={26} color={colors.primary} />
              <Text style={styles.fotoTexto}>Foto</Text>
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1, gap: 4 }}>{children}</View>
      </View>
      {abierto && (
        <View style={styles.fila}>
          <Opcion icono="photo-camera" texto="Cámara" onPress={() => tomar('camara')} />
          <Opcion icono="photo-library" texto="Galería" onPress={() => tomar('galeria')} />
          {!!uri && (
            <Opcion
              icono="delete-outline"
              texto="Quitar"
              onPress={() => {
                setAbierto(false);
                onCambio(null);
              }}
            />
          )}
        </View>
      )}
      {!!aviso && <Text style={styles.aviso}>{aviso}</Text>}
    </View>
  );
}

function Opcion({ icono, texto, onPress }: { icono: keyof typeof MaterialIcons.glyphMap; texto: string; onPress: () => void }) {
  return (
    <Pressable style={styles.opcion} onPress={onPress} accessibilityRole="button">
      <MaterialIcons name={icono} size={20} color={colors.primary} />
      <Text style={styles.opcionTexto}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  foto: { width: 72, height: 72, borderRadius: 12, backgroundColor: colors.surfaceChip },
  vacia: { alignItems: 'center', justifyContent: 'center', gap: 2 },
  fotoTexto: { fontFamily: fonts.semibold, fontSize: 12, color: colors.primary },
  opcion: { flex: 1, minHeight: 48, flexDirection: 'row', gap: 6, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceChip },
  opcionTexto: { fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  aviso: { fontFamily: fonts.regular, fontSize: 13, color: colors.atencionText },
});
