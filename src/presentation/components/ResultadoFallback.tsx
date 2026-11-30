import { MaterialIcons } from '@expo/vector-icons';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from '../theme';
import { StackHeader } from './StackHeader';

type AccionFallback = {
  etiqueta: string;
  onPress?: () => void;
  icono?: keyof typeof MaterialIcons.glyphMap;
  principal?: boolean;
};

type Props = {
  titulo: string;
  onBack?: () => void;
  icono?: 'arrow-back' | 'close';
  cargando?: boolean;
  mensajeCarga?: string;
  errorTitulo?: string;
  errorMensaje?: string;
  acciones?: AccionFallback[];
};

// Estado de carga o error de una pantalla de resultado.
// Siempre muestra el header y una salida para que el usuario nunca quede encerrado.
export function ResultadoFallback({
  titulo,
  onBack,
  icono = 'arrow-back',
  cargando = false,
  mensajeCarga = 'Cargando información…',
  errorTitulo = 'No pudimos mostrar esta pantalla',
  errorMensaje = 'Faltan datos o no se pudieron cargar. Volvé a intentarlo.',
  acciones = [],
}: Props) {
  const { bottom } = useSafeAreaInsets();

  if (cargando) {
    return (
      <View style={styles.screen}>
        <StackHeader titulo={titulo} icono={icono} onBack={onBack} />
        <View
          style={[styles.centro, { paddingBottom: 24 + bottom }]}
          accessibilityRole="progressbar"
          accessibilityLabel={mensajeCarga}
        >
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.cargando}>{mensajeCarga}</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <StackHeader titulo={titulo} icono={icono} onBack={onBack} />
      <View style={[styles.centro, { paddingBottom: 24 + bottom }]}>
        <View style={styles.circulo}>
          <MaterialIcons name="error-outline" size={40} color={colors.urgente} />
        </View>
        <Text style={styles.titulo}>{errorTitulo}</Text>
        <Text style={styles.mensaje}>{errorMensaje}</Text>
        {acciones.length > 0 && (
          <View style={styles.acciones}>
            {acciones.map((accion) => (
              <Pressable
                key={accion.etiqueta}
                style={[styles.boton, accion.principal ? styles.botonPrincipal : styles.botonSecundario]}
                onPress={accion.onPress}
                accessibilityRole="button"
                accessibilityLabel={accion.etiqueta}
              >
                {accion.icono && (
                  <MaterialIcons
                    name={accion.icono}
                    size={18}
                    color={accion.principal ? colors.onPrimary : colors.primary}
                  />
                )}
                <Text style={[styles.botonTexto, accion.principal ? styles.botonTextoPrincipal : styles.botonTextoSecundario]}>
                  {accion.etiqueta}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 },
  cargando: { fontFamily: fonts.regular, fontSize: 15, color: colors.textMuted, textAlign: 'center' },
  circulo: {
    width: 88,
    height: 88,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    backgroundColor: colors.errorCircleOuter,
  },
  titulo: { fontFamily: fonts.bold, fontSize: 21, color: colors.text, textAlign: 'center' },
  mensaje: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  acciones: { alignSelf: 'stretch', gap: 10, marginTop: 12 },
  boton: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    borderRadius: 9999,
  },
  botonPrincipal: { backgroundColor: colors.primary },
  botonSecundario: { backgroundColor: colors.surfaceChip },
  botonTexto: { fontFamily: fonts.semibold, fontSize: 15 },
  botonTextoPrincipal: { color: colors.onPrimary },
  botonTextoSecundario: { color: colors.primary },
});
