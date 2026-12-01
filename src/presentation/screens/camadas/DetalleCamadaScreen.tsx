import { MaterialIcons } from '@expo/vector-icons';
import { Image, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ETIQUETA_CASTRACION,
  ETIQUETA_ESTADO,
  ETIQUETA_GRAVEDAD,
  ETIQUETA_RESULTADO_TEST,
  ETIQUETA_VIRALES,
  especieLegible,
  testsPorEspecie,
} from '../../../domain/models/Caso';
import { borradorVacio, formatoFechaCorta } from '../../../domain/models/Rescate';
import { generarInformeCamadaTexto } from '../../../domain/services/AgruparCamadas';
import { ResultadoFallback } from '../../components/ResultadoFallback';
import { StackHeader } from '../../components/StackHeader';
import { UrgenciaBadge } from '../../components/UrgenciaBadge';
import { fotoCasoSource } from '../../components/fotoCaso';
import { useCamadas } from '../../hooks/useCamadas';
import { colors, fonts } from '../../theme';

type Params = { grupoId?: string; casoId?: string };

export function DetalleCamadaScreen({ route, navigation }: { route?: { params?: Params }; navigation?: any }) {
  const { bottom } = useSafeAreaInsets();
  const params = route?.params;
  const { grupos, cargando, recargar } = useCamadas();

  const grupo = grupos.find((g) =>
    params?.grupoId
      ? g.id === params.grupoId
      : params?.casoId
        ? g.integrantes.some((i) => i.caso.id === params.casoId)
        : false
  );

  const volver = () => navigation?.goBack?.();

  if (cargando && !grupo) {
    return (
      <ResultadoFallback
        titulo="Camada"
        onBack={volver}
        cargando
        mensajeCarga="Cargando integrantes e informes…"
      />
    );
  }

  if (!grupo) {
    return (
      <ResultadoFallback
        titulo="Camada"
        onBack={volver}
        errorTitulo="No encontramos esta camada"
        errorMensaje="Puede que todavía no tenga al menos 2 integrantes vinculados o que falte sincronizar."
        acciones={[
          { etiqueta: 'Reintentar', onPress: recargar, icono: 'refresh', principal: true },
          { etiqueta: 'Volver', onPress: volver, icono: 'arrow-back' },
        ]}
      />
    );
  }

  const base = grupo.integrantes.find((i) => i.activo)?.caso ?? grupo.integrantes[0].caso;

  const compartirInforme = () => {
    void Share.share({ message: generarInformeCamadaTexto(grupo) });
  };

  const agregarIntegrante = () => {
    navigation?.navigate?.('NuevoRescate', {
      paso: 1,
      borrador: {
        ...borradorVacio(),
        especie: base.especie,
        especieDetalle: base.especieDetalle ?? '',
        barrio: base.barrio,
        coordenadas: base.coordenadas ?? null,
        quienSigueCaso: base.quienSigueCaso,
        coordinadorId: base.coordinadorId ?? null,
        transitoNombre: base.transito.nombre,
        transitoTelefono: base.transito.telefono,
        transitoCorreo: base.transito.correo ?? '',
        historiaOrigen: base.historiaOrigen,
        ...(grupo.esCamadaConNombre ? { camada: grupo.nombre } : {}),
        relacionesIniciales: [
          {
            tipoRelacion: 'CAMADA_DE',
            casoDestinoId: base.id,
            nombreDestino: base.nombreProvisorio,
          },
        ],
      },
    });
  };

  return (
    <View style={styles.screen}>
      <StackHeader titulo={grupo.nombre} onBack={volver} />
      <ScrollView contentContainerStyle={[styles.main, { paddingBottom: 32 + bottom }]}>
        <View style={styles.resumenCard}>
          <View style={styles.resumenTop}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.titulo}>{grupo.nombre}</Text>
              <Text style={styles.subtitulo}>
                {grupo.especieResumen} · {grupo.barrioResumen}
              </Text>
              <Text style={styles.subtitulo}>Tránsito activo: {grupo.transitoResumen}</Text>
            </View>
            {grupo.urgenciaMaxima && <UrgenciaBadge urgencia={grupo.urgenciaMaxima} />}
          </View>

          <View style={styles.statsRow}>
            <Stat num={grupo.total} label="Total" />
            <Stat num={grupo.activos} label="Activos" color={colors.primary} />
            <Stat num={grupo.adoptados} label="Adoptados" color={colors.aldia} />
            {grupo.fallecidos > 0 && <Stat num={grupo.fallecidos} label="Fallecidos" color={colors.textMuted} />}
          </View>

          <View style={styles.accionesGrupo}>
            <Pressable style={styles.btnSecundario} onPress={compartirInforme} accessibilityRole="button">
              <MaterialIcons name="share" size={18} color={colors.primary} />
              <Text style={styles.btnSecundarioText}>Compartir informe</Text>
            </Pressable>
            <Pressable style={styles.btnPrimario} onPress={agregarIntegrante} accessibilityRole="button">
              <MaterialIcons name="person-add" size={18} color={colors.onPrimary} />
              <Text style={styles.btnPrimarioText}>Sumar animal</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.seccionTitulo}>Informes individuales ({grupo.total})</Text>

        {grupo.integrantes.map(({ caso, rol, urgencia, motivoUrgencia, activo }) => {
          const testsTexto =
            caso.especie === 'Gato'
              ? `Virales: ${ETIQUETA_VIRALES[caso.sanidad.virales]}`
              : testsPorEspecie(caso.especie)
                  .map((t) => {
                    const r = caso.testsAnimal?.find((x) => x.testId === t.id)?.resultado ?? 'PENDIENTE';
                    return `${t.nombre.split(' ')[0]}: ${ETIQUETA_RESULTADO_TEST[r]}`;
                  })
                  .join(' · ');

          return (
            <View key={caso.id} style={[styles.fichaCard, !activo && styles.fichaCerrada]}>
              <View style={styles.fichaTop}>
                <Image source={fotoCasoSource(caso)} style={[styles.foto, !activo && { opacity: 0.7 }]} />
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={styles.nombreRow}>
                    <Text style={styles.nombre}>{caso.nombreProvisorio}</Text>
                    <View style={styles.rolBadge}>
                      <Text style={styles.rolBadgeText}>{rol}</Text>
                    </View>
                  </View>
                  <Text style={styles.meta}>
                    {especieLegible(caso)} · {caso.edadEstimada}
                  </Text>
                  <View style={styles.badgesRow}>
                    <View
                      style={[
                        styles.estadoBadge,
                        caso.estadoCaso === 'ADOPTADO'
                          ? { backgroundColor: colors.aldiaBg }
                          : caso.estadoCaso === 'FALLECIDO'
                            ? { backgroundColor: colors.surfaceMuted }
                            : { backgroundColor: colors.primarySoft },
                      ]}
                    >
                      <Text
                        style={[
                          styles.estadoBadgeText,
                          caso.estadoCaso === 'ADOPTADO'
                            ? { color: colors.aldiaText }
                            : caso.estadoCaso === 'FALLECIDO'
                              ? { color: colors.textMuted }
                              : { color: colors.primary },
                        ]}
                      >
                        {ETIQUETA_ESTADO[caso.estadoCaso] || caso.estadoCaso}
                      </Text>
                    </View>
                    {activo && <UrgenciaBadge urgencia={urgencia} motivo={motivoUrgencia} />}
                  </View>
                </View>
              </View>

              <View style={styles.informeBox}>
                <Text style={styles.informeLinea}>
                  Gravedad: {ETIQUETA_GRAVEDAD[caso.gravedadClinica]} · Castración: {ETIQUETA_CASTRACION[caso.sanidad.castrado]}
                </Text>
                <Text style={styles.informeLinea}>{testsTexto}</Text>
                <Text style={styles.informeLinea}>
                  Tránsito: {caso.transito.nombre || 'Sin asignar'}
                  {caso.fechaUltimaRevision ? ` · Últ. rev: ${formatoFechaCorta(caso.fechaUltimaRevision)}` : ''}
                </Text>
              </View>

              <View style={styles.fichaAcciones}>
                <Pressable
                  style={styles.btnFicha}
                  onPress={() => navigation?.navigate?.('DetalleCaso', { casoId: caso.id })}
                  accessibilityRole="button"
                >
                  <MaterialIcons name="assignment" size={16} color={colors.primary} />
                  <Text style={styles.btnFichaText}>Ver ficha</Text>
                </Pressable>
                {activo && (
                  <Pressable
                    style={styles.btnEstado}
                    onPress={() => navigation?.navigate?.('CambioEstado', { casoId: caso.id })}
                    accessibilityRole="button"
                  >
                    <MaterialIcons name="swap-horiz" size={16} color={colors.onPrimary} />
                    <Text style={styles.btnEstadoText}>Cambiar estado</Text>
                  </Pressable>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function Stat({ num, label, color }: { num: number; label: string; color?: string }) {
  return (
    <View style={styles.statItem}>
      <Text style={[styles.statNum, color ? { color } : null]}>{num}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  main: { padding: 16, gap: 14 },
  resumenCard: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 12 },
  resumenTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  titulo: { fontFamily: fonts.bold, fontSize: 20, color: colors.text },
  subtitulo: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  statsRow: { flexDirection: 'row', gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.surfaceCard },
  statItem: { flex: 1, alignItems: 'center' },
  statNum: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  accionesGrupo: { flexDirection: 'row', gap: 8 },
  btnSecundario: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: colors.primarySoft,
  },
  btnSecundarioText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  btnPrimario: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: colors.primary,
  },
  btnPrimarioText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onPrimary },

  seccionTitulo: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, marginTop: 4 },
  fichaCard: { backgroundColor: colors.surface, borderRadius: 14, padding: 14, gap: 10 },
  fichaCerrada: { opacity: 0.88, borderWidth: 1, borderColor: colors.border },
  fichaTop: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  foto: { width: 64, height: 64, borderRadius: 12, backgroundColor: colors.surfaceChip },
  nombreRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  nombre: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  rolBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999, backgroundColor: colors.primarySoft },
  rolBadgeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  meta: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  badgesRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  estadoBadge: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 9999 },
  estadoBadgeText: { fontFamily: fonts.bold, fontSize: 12 },
  informeBox: { gap: 4, padding: 10, borderRadius: 10, backgroundColor: colors.surfaceCard },
  informeLinea: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  fichaAcciones: { flexDirection: 'row', gap: 8 },
  btnFicha: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: colors.surfaceChip,
  },
  btnFichaText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },
  btnEstado: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 9999,
    backgroundColor: colors.primary,
  },
  btnEstadoText: { fontFamily: fonts.bold, fontSize: 13, color: colors.onPrimary },
});
