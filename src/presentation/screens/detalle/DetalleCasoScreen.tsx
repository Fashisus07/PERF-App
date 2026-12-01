import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  diasEnEspera,
  especieLegible,
  etiquetaRelacionParaCaso,
  ETIQUETA_CASTRACION,
  ETIQUETA_ESTADO,
  ETIQUETA_EVENTO,
  ETIQUETA_GRAVEDAD,
  ETIQUETA_RESULTADO_TEST,
  ETIQUETA_VIRALES,
  ETIQUETA_VULNERABILIDAD,
  EventoHistorial,
  prioridadDeCaso,
  testsPorEspecie,
} from '../../../domain/models/Caso';
import { fotoCasoSource } from '../../components/fotoCaso';
import { StackHeader } from '../../components/StackHeader';
import { UrgenciaBadge } from '../../components/UrgenciaBadge';
import { esTextoCoordenadas } from '../../hooks/useUbicacion';
import { obtenerAjustes } from '../../hooks/useAjustes';
import { useAnimales } from '../../hooks/useAnimales';
import { useCamadas } from '../../hooks/useCamadas';
import { abrirWhatsApp } from '../../contacto';
import { BotonFavorito } from '../../components/BotonFavorito';
import { formatoFechaCorta, formatoFechaHoraCorta } from '../../../domain/models/Rescate';
import { useCaso } from '../../hooks/useCaso';
import { useCasoStore } from '../../stores/useCasoStore';
import { colors, fonts } from '../../theme';
import { ESTADOS_CASO, infoEstado } from '../estado/estadosCaso';
import { AgregarACamada } from './AgregarACamada';

/** "Hoy", "Ayer" o "Hace 5 días (13/11/2026)". */
function textoUltimaRevision(ms: number): string {
  const dias = Math.max(0, Math.floor((Date.now() - ms) / (24 * 60 * 60 * 1000)));
  const fecha = formatoFechaCorta(ms);
  if (dias === 0) return `Hoy (${fecha})`;
  if (dias === 1) return `Ayer (${fecha})`;
  return `Hace ${dias} días (${fecha})`;
}
const COLOR_PUNTO = [colors.primary, colors.atencion, '#bdc9c6'];

type Props = {
  route?: { params?: { casoId: string; estadoActualizado?: boolean } };
  navigation?: any;
};

export function DetalleCasoScreen({ route, navigation }: Props) {
  const { bottom } = useSafeAreaInsets();
  const casoId = route?.params?.casoId ?? '';
  const { caso, historial, cargando } = useCaso(casoId);
  const { animales } = useAnimales(casoId);
  const { grupos, todosCasos } = useCamadas();
  const grupoDelCaso = grupos.find((g) => g.integrantes.some((i) => i.caso.id === casoId));
  const umbral = useCasoStore((s) => s.umbralDias);
  const [favorito, setFavorito] = useState(false);
  const [aviso, setAviso] = useState(false);
  const [umbralDias, setUmbralDias] = useState(umbral);

  useEffect(() => {
    const cargarUmbral = () => {
      obtenerAjustes()
        .then((a) => setUmbralDias(a.umbralUrgenteDias))
        .catch(() => {});
    };
    cargarUmbral();
    const unsub = navigation?.addListener?.('focus', cargarUmbral);
    return unsub;
  }, [navigation]);

  const estadoActualizado = route?.params?.estadoActualizado;
  useEffect(() => {
    if (!estadoActualizado) return;
    setAviso(true);
    const t = setTimeout(() => setAviso(false), 2500);
    return () => clearTimeout(t);
  }, [estadoActualizado]);

  const header = (
    <StackHeader
      titulo="Ficha del caso"
      onBack={() => navigation?.goBack?.()}
      derecha={
        caso ? (
          <Pressable
            style={styles.btnEditarHeader}
            onPress={() => navigation?.navigate?.('EditarCaso', { casoId: caso.id })}
            accessibilityLabel="Editar datos del caso"
          >
            <MaterialIcons name="edit" size={20} color={colors.primary} />
          </Pressable>
        ) : undefined
      }
    />
  );

  if (cargando || !caso) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.centro}>
          {cargando ? (
            <>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.vacio, { marginTop: 12 }]}>Cargando ficha operativa...</Text>
            </>
          ) : (
            <View style={styles.errorBox}>
              <View style={styles.errorCircle}>
                <MaterialIcons name="pets" size={48} color={colors.textMuted} />
              </View>
              <Text style={styles.errorTitle}>Caso no encontrado</Text>
              <Text style={styles.errorSub}>
                No se encontró este caso en la base de datos local o fue removido.
              </Text>
              <Pressable style={styles.btnVolver} onPress={() => navigation?.goBack?.()}>
                <MaterialIcons name="arrow-back" size={18} color="#fff" />
                <Text style={styles.btnVolverText}>Volver al listado</Text>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    );
  }

  const calculoLive = prioridadDeCaso(caso, umbralDias);
  const urgencia = calculoLive.urgencia;
  const dias = diasEnEspera(caso);
  const estadoActual = caso.estadoCaso ?? 'EN_TRANSITO';
  const esArchivado = estadoActual === 'ADOPTADO' || estadoActual === 'FALLECIDO';
  const fotoSource = fotoCasoSource(caso);
  const fechaRescateTexto = formatoFechaCorta(caso.fechaRescate);

  const abrirMapa = () => {
    if (caso.coordenadas) {
      const url = `https://www.google.com/maps/search/?api=1&query=${caso.coordenadas.latitud},${caso.coordenadas.longitud}`;
      Linking.openURL(url).catch(() => {});
    }
  };

  const llamarTransito = () => {
    if (caso.transito.telefono) {
      Linking.openURL(`tel:${caso.transito.telefono}`).catch(() => {});
    }
  };

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={[styles.main, { paddingBottom: 60 + bottom }]}>
        {/* Hero con foto e identificación */}
        <View style={styles.hero}>
          <Image source={fotoSource} style={styles.heroImg} resizeMode="cover" />
          <View style={styles.badgesRow}>
            <UrgenciaBadge urgencia={urgencia} motivo={calculoLive.motivoUrgencia} grande />
            <View style={styles.badgesRight}>
              <View style={styles.badgeEspera}>
                <Text
                  style={styles.badgeEsperaText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {dias} {dias === 1 ? 'día' : 'días'} en espera
                </Text>
                <MaterialIcons name="hourglass-top" size={14} color={colors.atencion} />
              </View>
              {caso.syncStatus === 'PENDING' && (
                <View style={styles.badgeSync}>
                  <MaterialIcons name="cloud-queue" size={14} color="#fff" />
                  <Text style={styles.badgeSyncText}>Offline</Text>
                </View>
              )}
            </View>
          </View>

          <View style={styles.nameRow}>
            <View style={styles.nameInfo}>
              <View style={styles.nameLine}>
                <Text style={styles.nombre}>{caso.nombreProvisorio}</Text>
              </View>
              <Text style={styles.subtitulo}>
                {especieLegible(caso)} · {caso.edadEstimada || 'Edad a determinar'} · Coordina: {caso.quienSigueCaso || 'PERF'}
              </Text>
              {!!caso.creadoPorNombre && (
                <Text style={[styles.subtitulo, { opacity: 0.9 }]}>
                  Registrado por {caso.creadoPorNombre}
                </Text>
              )}
            </View>
            <BotonFavorito favorito={favorito} onAlternar={() => setFavorito((f) => !f)} />
          </View>
        </View>

        {/* Datos Principales de Rescate */}
        <View style={styles.infoGrid}>
          <View style={styles.infoCard}>
            <View style={[styles.infoIcon, { backgroundColor: '#9cf2e8' }]}>
              <MaterialIcons name="calendar-today" size={20} color="#00201d" />
            </View>
            <View style={styles.infoText}>
              <Text style={styles.infoLabel}>Fecha Rescate</Text>
              <Text style={styles.infoValue}>{fechaRescateTexto}</Text>
            </View>
          </View>

          <Pressable
            style={[styles.infoCard, !!caso.coordenadas && styles.infoCardClickeable]}
            onPress={abrirMapa}
            disabled={!caso.coordenadas}
          >
            <View style={[styles.infoIcon, { backgroundColor: colors.atencionBg }]}>
              <MaterialIcons name="location-on" size={20} color={colors.atencionText} />
            </View>
            <View style={[styles.infoText, { flex: 1 }]}>
              <Text style={styles.infoLabel}>Barrio Hallazgo</Text>
              <Text style={styles.infoValue} numberOfLines={1}>
                {esTextoCoordenadas(caso.barrio) ? 'Barrio sin confirmar (GPS)' : caso.barrio}
              </Text>
              {caso.coordenadas ? (
                <Text style={styles.infoSub}>Ver en mapa GPS</Text>
              ) : null}
            </View>
          </Pressable>
        </View>

        {/* Estado Operativo */}
        <View style={styles.estadoSection}>
          <View style={styles.estadoHeader}>
            <Text style={styles.seccionTitulo}>Estado Operativo</Text>
            {!esArchivado && (
              <Pressable
                onPress={() => navigation?.navigate?.('CambioEstado', { casoId: caso.id })}
                hitSlop={8}
                accessibilityLabel="Cambiar estado del caso"
              >
                <Text style={styles.link}>Cambiar estado</Text>
              </Pressable>
            )}
          </View>
          <View style={styles.estadoActualBox}>
            <View style={[styles.chipActualSolo, esArchivado && styles.chipArchivado]}>
              <MaterialIcons
                name={infoEstado(estadoActual).iconoChip}
                size={18}
                color={esArchivado ? colors.text : colors.onPrimary}
              />
              <Text
                style={[
                  styles.chipActualTexto,
                  { color: esArchivado ? colors.text : colors.onPrimary },
                ]}
              >
                {ETIQUETA_ESTADO[estadoActual]}
              </Text>
            </View>
            <Text style={styles.estadoActualDesc}>
              {infoEstado(estadoActual).descripcion}
            </Text>
          </View>
        </View>

        {/* Evaluación de Triaje y Prioridad Multicriterio */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={[styles.cardTitulo, { flex: 1 }]}>
              <MaterialIcons name="health-and-safety" size={22} color={colors.primary} />
              <Text style={styles.seccionTitulo}>Triaje y Priorización</Text>
            </View>
            {!esArchivado && (
              <Pressable
                style={styles.btnEditarSanidad}
                onPress={() => navigation?.navigate?.('EditarSanidad', { casoId: caso.id, foco: 'triaje' })}
                accessibilityLabel="Editar triaje y estado de salud"
              >
                <MaterialIcons name="edit" size={16} color={colors.primary} />
                <Text style={styles.btnEditarText}>Editar triaje</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.sanidadGrid}>
            <View style={styles.sanidadItem}>
              <Text style={styles.sanidadLabel}>Gravedad Clínica</Text>
              <Text style={styles.sanidadValor}>
                {caso.gravedadClinica ? ETIQUETA_GRAVEDAD[caso.gravedadClinica] : 'Moderada'}
              </Text>
            </View>
            <View style={styles.sanidadItem}>
              <Text style={styles.sanidadLabel}>Vulnerabilidad</Text>
              <Text style={styles.sanidadValor}>
                {caso.vulnerabilidad ? ETIQUETA_VULNERABILIDAD[caso.vulnerabilidad] : 'Estable'}
              </Text>
            </View>
            <View style={[styles.sanidadItem, { width: '100%' }]}>
              <Text style={styles.sanidadLabel}>Última revisión</Text>
              <Text style={styles.sanidadValor}>{textoUltimaRevision(caso.fechaUltimaRevision ?? caso.fechaRescate)}</Text>
            </View>
            <View style={[styles.sanidadItem, { width: '100%' }]}>
              <View style={styles.criterioRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.sanidadLabel}>Criterio de Urgencia</Text>
                  <Text style={[styles.sanidadValor, { fontFamily: fonts.bold, color: colors.primary }]}>
                    {calculoLive.motivoUrgencia}
                  </Text>
                </View>
                <View
                  style={[
                    styles.badgePrioridadMini,
                    {
                      backgroundColor:
                        urgencia === 'urgente'
                          ? colors.urgenteBg
                          : urgencia === 'atencion'
                          ? colors.atencionBg
                          : colors.aldiaBg,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.badgePrioridadMiniTexto,
                      {
                        color:
                          urgencia === 'urgente'
                            ? colors.urgenteText
                            : urgencia === 'atencion'
                            ? colors.atencionText
                            : colors.aldiaText,
                      },
                    ]}
                  >
                    {calculoLive.puntajePrioridad} pts
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {calculoLive.factoresMedicos.length > 0 && (
            <View style={styles.factoresBox}>
              <Text style={styles.factoresLabel}>Factores de la ficha médica y operativa:</Text>
              <View style={styles.factoresLista}>
                {calculoLive.factoresMedicos.map((factor, idx) => (
                  <View key={idx} style={styles.factorItem}>
                    <View style={styles.factorPunto} />
                    <Text style={styles.factorTexto}>{factor}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
        </View>

        {/* Ficha Sanitaria */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitulo}>
              <MaterialIcons name="medical-services" size={22} color={colors.primary} />
              <Text style={styles.seccionTitulo}>Ficha Sanitaria</Text>
            </View>
            <Pressable
              style={styles.btnEditarSanidad}
              onPress={() => navigation?.navigate?.('EditarSanidad', { casoId: caso.id })}
              accessibilityLabel="Editar ficha sanitaria"
            >
              <MaterialIcons name="edit" size={16} color={colors.primary} />
              <Text style={styles.btnEditarText}>Editar sanidad</Text>
            </Pressable>
          </View>

          <View style={styles.sanidadGrid}>
            <View style={styles.sanidadItem}>
              <Text style={styles.sanidadLabel}>Castración</Text>
              <Text style={styles.sanidadValor}>{ETIQUETA_CASTRACION[caso.sanidad.castrado]}</Text>
            </View>

            {caso.especie === 'Gato' ? (
              <View style={styles.sanidadItem}>
                <Text style={styles.sanidadLabel}>Virales VIF / ViLeF</Text>
                <Text style={styles.sanidadValor}>{ETIQUETA_VIRALES[caso.sanidad.virales]}</Text>
              </View>
            ) : (
              testsPorEspecie(caso.especie).map((t) => {
                const res = caso.testsAnimal?.find((r) => r.testId === t.id)?.resultado ?? 'PENDIENTE';
                return (
                  <View key={t.id} style={styles.sanidadItem}>
                    <Text style={styles.sanidadLabel} numberOfLines={1}>{t.nombre}</Text>
                    <Text style={styles.sanidadValor}>{ETIQUETA_RESULTADO_TEST[res]}</Text>
                  </View>
                );
              })
            )}

            <View style={styles.sanidadItem}>
              <Text style={styles.sanidadLabel}>1° Desparasitación</Text>
              <Text style={styles.sanidadValor}>
                {caso.sanidad.fechaPrimeraDesparasitacion
                  ? formatoFechaCorta(caso.sanidad.fechaPrimeraDesparasitacion)
                  : 'Pendiente'}
              </Text>
            </View>

            <View style={styles.sanidadItem}>
              <Text style={styles.sanidadLabel}>2° Desparasitación</Text>
              <Text style={styles.sanidadValor}>
                {caso.sanidad.fechaSegundaDesparasitacion
                  ? formatoFechaCorta(caso.sanidad.fechaSegundaDesparasitacion)
                  : 'Pendiente'}
              </Text>
            </View>

            {animales.length <= 1 && animales[0]?.pesoGramos != null && (
              <View style={styles.sanidadItem}>
                <Text style={styles.sanidadLabel}>Peso</Text>
                <Text style={styles.sanidadValor}>
                  {animales[0].pesoGramos >= 1000
                    ? `${(animales[0].pesoGramos / 1000).toFixed(2).replace('.', ',')} kg (${animales[0].pesoGramos} g)`
                    : `${animales[0].pesoGramos} g`}
                </Text>
              </View>
            )}

            {animales.length <= 1 && animales[0]?.embarazada && (
              <View style={styles.sanidadItem}>
                <Text style={styles.sanidadLabel}>Gestación</Text>
                <Text style={styles.sanidadValor}>Embarazada / Preñada</Text>
              </View>
            )}

            {animales.length <= 1 && animales[0]?.fallecido && (
              <View style={styles.sanidadItem}>
                <Text style={styles.sanidadLabel}>Estado vital</Text>
                <Text style={[styles.sanidadValor, { color: colors.urgenteText }]}>
                  Fallecido{animales[0].motivoFallecimiento ? ` (${animales[0].motivoFallecimiento})` : ''}
                </Text>
              </View>
            )}
          </View>

          {animales.length > 1 && (
            <View style={{ marginTop: 12, gap: 8 }}>
              <Text style={styles.notasTitulo}>Detalle por animal ({animales.length}):</Text>
              {animales.map((a) => {
                const testsResumen =
                  caso.especie === 'Gato'
                    ? ETIQUETA_VIRALES[a.virales]
                    : testsPorEspecie(caso.especie)
                        .map((t) => {
                          const r = caso.testsAnimal?.find((x) => x.animalId === a.id && x.testId === t.id)?.resultado ?? 'PENDIENTE';
                          return `${t.nombre.split(' ')[0]}: ${ETIQUETA_RESULTADO_TEST[r]}`;
                        })
                        .join(' · ');
                const extras = [
                  a.pesoGramos != null ? `${a.pesoGramos} g` : null,
                  a.embarazada ? 'Embarazada' : null,
                  a.fallecido ? 'Fallecido' : null,
                ].filter(Boolean);
                return (
                  <View key={a.id} style={styles.notas}>
                    <Text style={styles.notasTitulo}>
                      {a.nombre} · Castración: {ETIQUETA_CASTRACION[a.castrado]}
                    </Text>
                    <Text style={styles.notasText}>
                      {testsResumen}
                      {extras.length ? ` · ${extras.join(' · ')}` : ''}
                    </Text>
                  </View>
                );
              })}
            </View>
          )}

          {caso.estadoVisible ? (
            <View style={styles.notas}>
              <Text style={styles.notasTitulo}>Condición visible al rescate:</Text>
              <Text style={styles.notasText}>{caso.estadoVisible}</Text>
            </View>
          ) : null}
        </View>

        {/* Parentesco y Camada (vínculos entre animales individuales) */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitulo}>
              <MaterialIcons name="family-restroom" size={22} color={colors.primary} />
              <Text style={styles.seccionTitulo}>Parentesco y Camada</Text>
            </View>
            <Pressable
              style={styles.btnEditarSanidad}
              onPress={() => navigation?.navigate?.('EditarCaso', { casoId: caso.id })}
              accessibilityLabel="Vincular familiares"
            >
              <MaterialIcons name="add-link" size={16} color={colors.primary} />
              <Text style={styles.btnEditarText}>Vincular</Text>
            </Pressable>
          </View>

          {caso.relaciones && caso.relaciones.length > 0 ? (
            <View style={styles.chips}>
              {caso.relaciones.map((rel) => {
                const nombresPorId = new Map(todosCasos.map((c) => [c.id, c.nombreProvisorio]));
                const info = etiquetaRelacionParaCaso(rel, caso.id, nombresPorId);
                return (
                  <Pressable
                    key={info.relacionId}
                    style={[styles.chip, !!info.targetCasoId && { backgroundColor: colors.primarySoft }]}
                    disabled={!info.targetCasoId}
                    onPress={() => {
                      if (!info.targetCasoId) return;
                      if (navigation?.push) navigation.push('DetalleCaso', { casoId: info.targetCasoId });
                      else navigation?.navigate?.('DetalleCaso', { casoId: info.targetCasoId });
                    }}
                  >
                    <MaterialIcons name="pets" size={14} color={colors.primary} />
                    <Text style={[styles.chipText, { color: info.targetCasoId ? colors.primary : colors.text }]}>
                      {info.texto}
                    </Text>
                    {!!info.targetCasoId && (
                      <MaterialIcons name="chevron-right" size={16} color={colors.primary} />
                    )}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <Text style={styles.notasText}>
              Sin vínculos familiares registrados. Tocá "Vincular" para asociar padres, hijos o hermanos de camada.
            </Text>
          )}
          {grupoDelCaso && (
            <Pressable
              style={[styles.btnEditarSanidad, { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8 }]}
              onPress={() => navigation?.navigate?.('DetalleCamada', { grupoId: grupoDelCaso.id })}
              accessibilityRole="button"
            >
              <MaterialIcons name="group" size={16} color={colors.primary} />
              <Text style={styles.btnEditarText}>
                Ver camada / familia completa ({grupoDelCaso.total})
              </Text>
            </Pressable>
          )}
          <AgregarACamada key={caso.id} caso={caso} casosDisponibles={todosCasos} />
        </View>

        {/* Hogar de Tránsito */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitulo}>
              <MaterialIcons name="home" size={22} color={colors.primary} />
              <Text style={styles.seccionTitulo}>Hogar de Tránsito</Text>
            </View>
            <Pressable
              style={styles.btnEditarSanidad}
              onPress={() => navigation?.navigate?.('EditarCaso', { casoId: caso.id })}
              accessibilityLabel="Editar hogar de tránsito"
            >
              <MaterialIcons name="edit" size={16} color={colors.primary} />
              <Text style={styles.btnEditarText}>Editar</Text>
            </Pressable>
          </View>

          <View style={styles.transitoRow}>
            <View style={styles.transitoInfo}>
              <Text style={styles.transitoNombre}>
                {caso.transito.nombre || 'Sin hogar de tránsito asignado'}
              </Text>
              <Text style={styles.transitoTelefono}>
                {caso.transito.telefono || 'Sin celular de contacto registrado'}
              </Text>
              {caso.transito.correo ? (
                <Text style={styles.transitoSub}>{caso.transito.correo}</Text>
              ) : null}
            </View>

            {caso.transito.telefono ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable
                  style={[styles.llamarBtn, { backgroundColor: '#25D366' }]}
                  onPress={() => abrirWhatsApp(caso.transito.telefono, `Hola ${caso.transito.nombre || ''}, te escribo de PERF por ${caso.nombreProvisorio}.`)}
                  accessibilityLabel="Escribir por WhatsApp al tránsito"
                >
                  <MaterialCommunityIcons name="whatsapp" size={24} color="#fff" />
                </Pressable>
                <Pressable
                  style={styles.llamarBtn}
                  onPress={llamarTransito}
                  accessibilityLabel="Llamar al tránsito"
                >
                  <MaterialIcons name="call" size={20} color="#fff" />
                </Pressable>
              </View>
            ) : null}
          </View>
        </View>

        {/* Historia y Comportamiento */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardTitulo}>
              <MaterialIcons name="psychology" size={22} color={colors.primary} />
              <Text style={styles.seccionTitulo}>Historia y Comportamiento</Text>
            </View>
            <Pressable
              style={styles.btnEditarSanidad}
              onPress={() => navigation?.navigate?.('EditarCaso', { casoId: caso.id })}
              accessibilityLabel="Editar historia y comportamiento"
            >
              <MaterialIcons name="edit" size={16} color={colors.primary} />
              <Text style={styles.btnEditarText}>Editar</Text>
            </Pressable>
          </View>

          {caso.historiaOrigen ? (
            <View style={styles.bloqueTexto}>
              <Text style={styles.bloqueLabel}>Antecedentes / Origen:</Text>
              <Text style={styles.bloqueContenido}>{caso.historiaOrigen}</Text>
            </View>
          ) : null}

          {caso.personalidad ? (
            <View style={styles.bloqueTexto}>
              <Text style={styles.bloqueLabel}>Personalidad:</Text>
              <Text style={styles.bloqueContenido}>{caso.personalidad}</Text>
            </View>
          ) : null}

          {!caso.historiaOrigen && !caso.personalidad && (
            <Text style={styles.historialVacioTexto}>
              Sin antecedentes ni notas de comportamiento cargadas. Toca Editar para completarlas.
            </Text>
          )}
        </View>

        {/* Historial de Eventos (SQLite) */}
        <View style={[styles.card, { gap: 16 }]}>
          <View style={styles.cardHeader}>
            <View>
              <View style={styles.cardTitulo}>
                <MaterialIcons name="history" size={22} color={colors.primary} />
                <Text style={styles.seccionTitulo}>Línea de Tiempo Operativa</Text>
              </View>
              <Text style={styles.cantidad}>
                {historial.length} {historial.length === 1 ? 'evento registrado' : 'eventos registrados'}
              </Text>
            </View>
            <Pressable
              style={styles.btnEditarSanidad}
              onPress={() => navigation?.navigate?.('NuevaNotaHistorial', { casoId: caso.id })}
              accessibilityLabel="Agregar nota"
            >
              <MaterialIcons name="add-comment" size={16} color={colors.primary} />
              <Text style={styles.btnEditarText}>+ Nota</Text>
            </Pressable>
          </View>

          {historial.length > 0 ? (
            <View>
              {historial.map((ev, i) => (
                <ItemHistorial
                  key={ev.id || i}
                  evento={ev}
                  color={COLOR_PUNTO[Math.min(i, 2)]}
                  ultimo={i === historial.length - 1}
                />
              ))}
            </View>
          ) : (
            <View style={styles.historialVacio}>
              <MaterialIcons name="info-outline" size={20} color={colors.textSubtle} />
              <Text style={styles.historialVacioTexto}>
                Aún no hay notas o eventos clínicos registrados.
              </Text>
            </View>
          )}
        </View>

        {/* Acciones principales */}
        <View style={styles.acciones}>
          {esArchivado ? (
            <View style={styles.archivadoBox}>
              <View style={styles.archivadoHeader}>
                <MaterialIcons name="archive" size={22} color={colors.primary} />
                <Text style={styles.archivadoTitulo}>Caso en Archivo Histórico</Text>
              </View>
              <Text style={styles.archivadoDesc}>
                Este animal completó su ciclo de rescate ({ETIQUETA_ESTADO[estadoActual]}). La ficha permanece para consulta histórica.
              </Text>
              <Pressable
                style={styles.btnEstado}
                onPress={() => navigation?.navigate?.('CambioEstado', { casoId: caso.id })}
              >
                <MaterialIcons name="swap-horiz" size={20} color={colors.primary} />
                <Text style={styles.btnEstadoText}>Cambiar estado o reactivar caso</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Pressable
                style={styles.btnTurno}
                onPress={() => navigation?.navigate?.('AgendarTurno', { casoId: caso.id })}
              >
                <MaterialIcons name="event-available" size={22} color="#fff" />
                <Text style={styles.btnTurnoText}>Agendar turno veterinario</Text>
              </Pressable>

              <Pressable
                style={styles.btnEstado}
                onPress={() => navigation?.navigate?.('CambioEstado', { casoId: caso.id })}
              >
                <MaterialIcons name="swap-horiz" size={20} color={colors.primary} />
                <Text style={styles.btnEstadoText}>Actualizar estado del caso</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>

      {aviso && (
        <View style={[styles.toast, { bottom: 24 + bottom }]} pointerEvents="none">
          <MaterialIcons name="check-circle" size={20} color={colors.toastIcon} />
          <Text style={styles.toastText}>Ficha actualizada con éxito</Text>
        </View>
      )}
    </View>
  );
}

function ItemHistorial({ evento, color, ultimo }: { evento: EventoHistorial; color: string; ultimo: boolean }) {
  const fechaTexto = formatoFechaHoraCorta(evento.fecha);

  return (
    <View style={styles.itemRow}>
      <View style={styles.dotCol}>
        <View style={[styles.dot, { backgroundColor: color }]}>
          <View style={styles.dotInner} />
        </View>
        {!ultimo && <View style={styles.linea} />}
      </View>
      <View style={styles.itemContent}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemTipo}>{ETIQUETA_EVENTO[evento.tipo] || evento.tipo}</Text>
          <Text style={styles.itemFecha}>{fechaTexto}</Text>
        </View>
        <Text style={styles.itemDetalle}>{evento.descripcion}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  vacio: { fontFamily: fonts.medium, fontSize: 15, color: colors.textMuted },
  main: { padding: 16, gap: 16 },
  hero: {
    height: 240,
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: colors.surfaceChip,
  },
  heroImg: { width: '100%', height: '100%' },
  badgesRow: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    rowGap: 6,
    columnGap: 6,
  },
  badgesRight: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    maxWidth: '100%',
  },
  badgeEspera: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    maxWidth: '100%',
    gap: 4,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeEsperaText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 11.5, color: '#fff' },
  badgeSync: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(217, 119, 6, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 20,
  },
  badgeSyncText: { fontFamily: fonts.bold, fontSize: 11, color: '#fff' },
  nameRow: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    paddingTop: 40,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  nameInfo: { flex: 1, gap: 4 },
  nameLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  nombre: { fontFamily: fonts.bold, fontSize: 22, color: '#fff' },
  badgeCamada: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeCamadaText: { fontFamily: fonts.bold, fontSize: 12, color: '#fff' },
  subtitulo: { fontFamily: fonts.medium, fontSize: 13, color: '#e0e0e0' },
  star: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoGrid: { flexDirection: 'row', gap: 12 },
  infoCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoCardClickeable: { borderWidth: 1, borderColor: colors.primarySoft || '#E8F5E9' },
  infoIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  infoText: { gap: 2 },
  infoLabel: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSubtle },
  infoValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  infoSub: { fontFamily: fonts.semibold, fontSize: 11, color: colors.primary },
  estadoSection: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  estadoHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  estadoActualBox: {
    gap: 8,
    paddingTop: 4,
  },
  chipActualSolo: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    minHeight: 44,
  },
  chipArchivado: {
    backgroundColor: colors.surfaceChip,
  },
  chipActualTexto: {
    fontFamily: fonts.bold,
    fontSize: 15,
  },
  estadoActualDesc: {
    fontFamily: fonts.regular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.textMuted,
  },
  seccionTitulo: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  link: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceChip,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  chipActivo: { backgroundColor: colors.primary },
  chipText: { fontFamily: fonts.semibold, fontSize: 13 },
  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    gap: 12,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitulo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cantidad: { fontFamily: fonts.regular, fontSize: 13, color: colors.textSubtle, marginTop: 2 },
  animalFila: { padding: 12, borderRadius: 12, backgroundColor: colors.surfaceCard, gap: 2 },
  animalNombre: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  animalDato: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  sanidadGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  sanidadItem: {
    width: '48%',
    backgroundColor: colors.surfaceChip,
    padding: 10,
    borderRadius: 10,
    gap: 4,
  },
  sanidadLabel: { fontFamily: fonts.regular, fontSize: 11, color: colors.textSubtle },
  sanidadValor: { fontFamily: fonts.bold, fontSize: 13, color: colors.text },
  notas: {
    backgroundColor: colors.surfaceChip,
    padding: 12,
    borderRadius: 10,
    gap: 4,
  },
  notasTitulo: { fontFamily: fonts.semibold, fontSize: 12, color: colors.textSubtle },
  notasText: { fontFamily: fonts.regular, fontSize: 13, color: colors.text },
  transitoRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  transitoInfo: { flex: 1, gap: 2 },
  transitoNombre: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  transitoTelefono: { fontFamily: fonts.medium, fontSize: 13, color: colors.textMuted },
  transitoSub: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSubtle },
  llamarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bloqueTexto: { gap: 4 },
  bloqueLabel: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textSubtle },
  bloqueContenido: { fontFamily: fonts.regular, fontSize: 14, color: colors.text, lineHeight: 20 },
  itemRow: { flexDirection: 'row', gap: 12 },
  dotCol: { alignItems: 'center', width: 20 },
  dot: { width: 14, height: 14, borderRadius: 7, alignItems: 'center', justifyContent: 'center' },
  dotInner: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#fff' },
  linea: { width: 2, flex: 1, backgroundColor: '#e0e0e0', marginVertical: 4 },
  itemContent: { flex: 1, paddingBottom: 16, gap: 4 },
  itemHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  itemTipo: { fontFamily: fonts.bold, fontSize: 14, color: colors.text },
  itemFecha: { fontFamily: fonts.regular, fontSize: 12, color: colors.textSubtle },
  itemDetalle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  acciones: { gap: 10, marginTop: 8 },
  btnTurno: {
    height: 52,
    backgroundColor: colors.primary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnTurnoText: { fontFamily: fonts.bold, fontSize: 15, color: '#fff' },
  btnEstado: {
    height: 48,
    backgroundColor: colors.surfaceChip,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnEstadoText: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.toastBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 30,
  },
  toastText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.toastText },
  errorBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  errorCircle: {
    width: 80,
    height: 80,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surfaceChip,
  },
  errorTitle: { fontFamily: fonts.bold, fontSize: 18, color: colors.text },
  errorSub: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 20 },
  btnVolver: {
    marginTop: 8,
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    borderRadius: 9999,
  },
  btnVolverText: { fontFamily: fonts.semibold, fontSize: 14, color: '#fff' },

  archivadoBox: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  archivadoHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  archivadoTitulo: { fontFamily: fonts.bold, fontSize: 16, color: colors.primary },
  archivadoDesc: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.textMuted },
  badgePrioridadMini: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgePrioridadMiniTexto: {
    fontFamily: fonts.bold,
    fontSize: 12,
  },
  btnEditarSanidad: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
  },
  // Solo el lápiz: se entiende que es "editar" y no le quita lugar al título.
  btnEditarHeader: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9999,
    backgroundColor: colors.primarySoft,
  },
  criterioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  factoresBox: {
    gap: 8,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    padding: 12,
  },
  factoresLabel: {
    fontFamily: fonts.semibold,
    fontSize: 12.5,
    color: colors.textSubtle,
  },
  factoresLista: {
    gap: 6,
  },
  factorItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  factorPunto: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.primary,
    marginTop: 7,
  },
  factorTexto: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 13.5,
    lineHeight: 20,
    color: colors.text,
  },
  btnEditarText: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.primary,
  },
  historialVacio: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surfaceChip,
    padding: 12,
    borderRadius: 10,
  },
  historialVacioTexto: {
    fontFamily: fonts.regular,
    fontSize: 13,
    color: colors.textSubtle,
    flex: 1,
  },
});
