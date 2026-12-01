import { MaterialIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Urgencia } from '../../domain/models/Caso';
import { colors, fonts } from '../theme';

const CONFIG = {
  urgente: {
    label: 'Urgente',
    icon: 'warning' as const,
    iconGrande: 'error' as const,
    bg: colors.urgenteBg,
    fg: colors.urgenteText,
  },
  atencion: {
    label: 'Atención',
    icon: 'schedule' as const,
    iconGrande: 'schedule' as const,
    bg: colors.atencionBg,
    fg: colors.atencionText,
  },
  aldia: {
    label: 'Al día',
    icon: 'check-circle' as const,
    iconGrande: 'check-circle' as const,
    bg: colors.aldiaBg,
    fg: colors.aldiaText,
  },
} as const;

export function UrgenciaBadge({
  urgencia,
  grande,
  motivo,
}: {
  urgencia: Urgencia;
  grande?: boolean;
  motivo?: string;
}) {
  const c = CONFIG[urgencia] || CONFIG.aldia;
  const texto = motivo || c.label;

  return (
    <View style={[styles.badge, grande && styles.badgeGrande, { backgroundColor: c.bg }]}>
      <MaterialIcons name={grande ? c.iconGrande : c.icon} size={grande ? 16 : 14} color={c.fg} />
      <Text
        style={[styles.text, grande && styles.textGrande, { color: c.fg }]}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        ellipsizeMode="tail"
      >
        {texto}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    maxWidth: '100%',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  badgeGrande: {
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  textGrande: {
    fontFamily: fonts.bold,
    fontSize: 12.5,
  },
  text: {
    flexShrink: 1,
    fontFamily: fonts.semibold,
    fontSize: 12,
  },
});
