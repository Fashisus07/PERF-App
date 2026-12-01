import { MaterialIcons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { ETIQUETA_ESTADO } from '../../../domain/models/Caso';
import { GrupoCamada } from '../../../domain/services/AgruparCamadas';
import { AppHeader } from '../../components/AppHeader';
import { NuevoRescateFab } from '../../components/NuevoRescateFab';
import { UrgenciaBadge } from '../../components/UrgenciaBadge';
import { fotoCasoSource } from '../../components/fotoCaso';
import { useCamadas } from '../../hooks/useCamadas';
import { colors, fonts } from '../../theme';

type FiltroCamadas = 'todas' | 'activas' | 'historicas';

const FILTROS: { key: FiltroCamadas; label: string }[] = [
  { key: 'todas', label: 'Todas' },
  { key: 'activas', label: 'Con activos' },
  { key: 'historicas', label: 'Históricas' },
];

export function CamadasScreen({ navigation }: { navigation?: any }) {
  const { grupos, cargando, error, recargar } = useCamadas();
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState<FiltroCamadas>('todas');

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return grupos.filter((g) => {
      if (filtro === 'activas' && g.activos === 0) return false;
      if (filtro === 'historicas' && g.activos > 0) return false;
      if (!q) return true;
      return (
        g.nombre.toLowerCase().includes(q) ||
        g.barrioResumen.toLowerCase().includes(q) ||
        g.integrantes.some((i) => i.caso.nombreProvisorio.toLowerCase().includes(q))
      );
    });
  }, [grupos, busqueda, filtro]);

  const resumenTotal = useMemo(
    () => ({
      grupos: grupos.length,
      activos: grupos.reduce((acc, g) => acc + g.activos, 0),
      adoptados: grupos.reduce((acc, g) => acc + g.adoptados, 0),
    }),
    [grupos]
  );

  const abrirDetalle = (grupo: GrupoCamada) => {
    navigation?.navigate?.('DetalleCamada', { grupoId: grupo.id });
  };

  const nuevoRescate = () => navigation?.navigate?.('NuevoRescate');

  if (cargando && grupos.length === 0) {
    return (
      <View style={styles.screen}>
        <AppHeader subtitle="Camadas" />
        <View style={styles.centro}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.estadoTexto}>Cargando camadas y grupos familiares…</Text>
        </View>
        <NuevoRescateFab onPress={nuevoRescate} />
      </View>
    );
  }

  if (error && grupos.length === 0) {
    return (
      <View style={styles.screen}>
        <AppHeader subtitle="Camadas" />
        <View style={styles.centro}>
          <MaterialIcons name="cloud-off" size={36} color={colors.textMuted} />
          <Text style={styles.estadoTitulo}>No pudimos cargar las camadas</Text>
          <Pressable style={styles.btnPrimario} onPress={recargar} accessibilityRole="button">
            <MaterialIcons name="refresh" size={18} color={colors.onPrimary} />
            <Text style={styles.btnPrimarioText}>Reintentar</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const header = (
    <View style={{ gap: 12, marginBottom: 4 }}>
      <View style={styles.summaryPill}>
        <MaterialIcons name="group" size={16} color={colors.primary} />
        <Text style={styles.summaryText}>
          {resumenTotal.grupos} {resumenTotal.grupos === 1 ? 'camada/familia' : 'camadas/familias'} · {resumenTotal.activos} activos · {resumenTotal.adoptados} adoptados
        </Text>
      </View>

      <View style={styles.search}>
        <MaterialIcons name="search" size={20} color={colors.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por camada, barrio o animal..."
          placeholderTextColor={colors.placeholder}
          value={busqueda}
          onChangeText={setBusqueda}
        />
      </View>

      <View style={styles.filtros}>
        {FILTROS.map((f) => {
          const activo = filtro === f.key;
          return (
            <Pressable
              key={f.key}
              style={[styles.filtroChip, activo && styles.filtroChipActivo]}
              onPress={() => setFiltro(f.key)}
            >
              <Text style={[styles.filtroText, activo && styles.filtroTextActivo]}>{f.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.screen}>
      <AppHeader subtitle="Camadas" />
      <FlatList
        data={filtrados}
        keyExtractor={(g) => g.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={header}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        renderItem={({ item }) => <CamadaCard grupo={item} onPress={() => abrirDetalle(item)} />}
        ListEmptyComponent={
          <View style={styles.vacio}>
            <View style={styles.vacioCirculo}>
              <MaterialIcons name="group" size={34} color={colors.primary} />
            </View>
            <Text style={styles.estadoTitulo}>
              {grupos.length === 0 ? 'Todavía no hay camadas o familias' : 'Sin resultados para ese filtro'}
            </Text>
            <Text style={styles.estadoTexto}>
              {grupos.length === 0
                ? 'Acá se agrupan rescates con relación de madre, padre o hermanos (incluidos adoptados y fallecidos). Los animales únicos figuran en Casos y Archivo.'
                : 'Probá limpiar la búsqueda o cambiar a "Todas".'}
            </Text>
            {grupos.length === 0 && (
              <Pressable style={styles.btnPrimario} onPress={nuevoRescate} accessibilityRole="button">
                <MaterialIcons name="add" size={18} color={colors.onPrimary} />
                <Text style={styles.btnPrimarioText}>Registrar camada / rescate</Text>
              </Pressable>
            )}
          </View>
        }
      />
      <NuevoRescateFab onPress={nuevoRescate} />
    </View>
  );
}

function CamadaCard({ grupo, onPress }: { grupo: GrupoCamada; onPress: () => void }) {
  const chipsEstado: { label: string; bg: string; fg: string }[] = [];
  if (grupo.enTransito > 0) chipsEstado.push({ label: `${grupo.enTransito} En tránsito`, bg: colors.surfaceChip, fg: colors.text });
  if (grupo.enClinica > 0) chipsEstado.push({ label: `${grupo.enClinica} En clínica`, bg: colors.urgenteBg, fg: colors.urgenteText });
  if (grupo.enAdopcion + grupo.preAdoptado > 0) {
    chipsEstado.push({ label: `${grupo.enAdopcion + grupo.preAdoptado} Adopción`, bg: colors.primarySoft, fg: colors.primary });
  }
  if (grupo.adoptados > 0) chipsEstado.push({ label: `${grupo.adoptados} Adoptado${grupo.adoptados > 1 ? 's' : ''}`, bg: colors.aldiaBg, fg: colors.aldiaText });
  if (grupo.fallecidos > 0) chipsEstado.push({ label: `${grupo.fallecidos} Fallecido${grupo.fallecidos > 1 ? 's' : ''}`, bg: colors.surfaceMuted, fg: colors.textMuted });

  return (
    <Pressable style={styles.card} onPress={onPress} accessibilityRole="button">
      <View style={styles.cardTop}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.cardTitulo} numberOfLines={2}>{grupo.nombre}</Text>
          <Text style={styles.cardSub} numberOfLines={1}>
            {grupo.especieResumen} · {grupo.barrioResumen} · {grupo.total} integrantes
          </Text>
        </View>
        {grupo.urgenciaMaxima ? (
          <UrgenciaBadge urgencia={grupo.urgenciaMaxima} />
        ) : (
          <View style={styles.cerradaBadge}>
            <Text style={styles.cerradaBadgeText}>Histórica</Text>
          </View>
        )}
      </View>

      <View style={styles.chipsWrap}>
        {chipsEstado.map((c) => (
          <View key={c.label} style={[styles.estadoChip, { backgroundColor: c.bg }]}>
            <Text style={[styles.estadoChipText, { color: c.fg }]}>{c.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.miembrosList}>
        {grupo.integrantes.slice(0, 4).map(({ caso, rol, activo }) => (
          <View key={caso.id} style={styles.miembroRow}>
            <Image source={fotoCasoSource(caso)} style={[styles.miembroFoto, !activo && { opacity: 0.65 }]} />
            <Text style={[styles.miembroNombre, !activo && styles.miembroInactivo]} numberOfLines={1}>
              {caso.nombreProvisorio}
            </Text>
            <Text style={styles.miembroRol}>{rol}</Text>
            <Text style={styles.miembroEstado}>{ETIQUETA_ESTADO[caso.estadoCaso]}</Text>
          </View>
        ))}
        {grupo.integrantes.length > 4 && (
          <Text style={styles.masTexto}>+{grupo.integrantes.length - 4} integrante(s) más…</Text>
        )}
      </View>

      <View style={styles.cardCta}>
        <Text style={styles.cardCtaText}>Ver informes y gestionar camada</Text>
        <MaterialIcons name="chevron-right" size={18} color={colors.primary} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 96 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 32 },
  summaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  summaryText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary, flexShrink: 1 },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  filtros: { flexDirection: 'row', gap: 8 },
  filtroChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceChip,
  },
  filtroChipActivo: { backgroundColor: colors.primary },
  filtroText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  filtroTextActivo: { color: colors.onPrimary },

  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  cardTitulo: { fontFamily: fonts.bold, fontSize: 17, color: colors.text },
  cardSub: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  cerradaBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999, backgroundColor: colors.surfaceChip },
  cerradaBadgeText: { fontFamily: fonts.bold, fontSize: 12, color: colors.textMuted },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  estadoChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9999 },
  estadoChipText: { fontFamily: fonts.semibold, fontSize: 12 },
  miembrosList: { gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.surfaceCard },
  miembroRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  miembroFoto: { width: 28, height: 28, borderRadius: 8, backgroundColor: colors.surfaceChip },
  miembroNombre: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, color: colors.text },
  miembroInactivo: { color: colors.textMuted },
  miembroRol: { fontFamily: fonts.bold, fontSize: 12, color: colors.primary },
  miembroEstado: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
  masTexto: { fontFamily: fonts.medium, fontSize: 12, color: colors.textSubtle },
  cardCta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 4 },
  cardCtaText: { fontFamily: fonts.bold, fontSize: 13, color: colors.primary },

  vacio: { alignItems: 'center', gap: 10, paddingVertical: 40, paddingHorizontal: 20 },
  vacioCirculo: {
    width: 72,
    height: 72,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  estadoTitulo: { fontFamily: fonts.bold, fontSize: 17, color: colors.text, textAlign: 'center' },
  estadoTexto: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted, textAlign: 'center' },
  btnPrimario: {
    marginTop: 6,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
    borderRadius: 9999,
    backgroundColor: colors.primary,
  },
  btnPrimarioText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.onPrimary },
});
