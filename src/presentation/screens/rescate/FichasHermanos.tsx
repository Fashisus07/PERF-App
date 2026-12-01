import { MaterialIcons } from '@expo/vector-icons';
import { useCallback, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Especie,
  ETIQUETA_CASTRACION,
  ETIQUETA_RESULTADO_TEST,
  ETIQUETA_VIRALES,
  EstadoCastracion,
  EstadoVirales,
  GravedadClinica,
  ResultadoTestViral,
  testsPorEspecie,
  Vulnerabilidad,
} from '../../../domain/models/Caso';
import { generarUUID } from '../../../data/local/uuid';
import { ETIQUETA_ROL_CAMADA, FichaHermano, HermanoBorrador, resumenFichaHermano } from '../../../domain/models/Rescate';
import { PlanDesparasitacionCard } from '../../components/PlanDesparasitacionCard';
import { colors, fonts } from '../../theme';
import { FotoAnimal } from './FotoAnimal';

const GRAVEDADES: [GravedadClinica, string][] = [['CRITICA', 'Crítica'], ['MODERADA', 'Moderada'], ['LEVE', 'Leve'], ['SANA', 'Sana']];
const VULNERABILIDADES: [Vulnerabilidad, string][] = [
  ['LACTANTE_SIN_MADRE', 'Lactante sin madre'],
  ['SIN_TRANSITO', 'Sin tránsito'],
  ['EN_TRATAMIENTO', 'En tratamiento'],
  ['ESTABLE', 'Estable'],
];
const CASTRACION: EstadoCastracion[] = ['PENDIENTE', 'SI', 'NO'];
const VIRALES: EstadoVirales[] = ['PENDIENTE', 'NEGATIVO', 'VIF_POSITIVO', 'VILEF_POSITIVO', 'AMBOS_POSITIVOS'];
const RESULTADOS: ResultadoTestViral[] = ['PENDIENTE', 'NEGATIVO', 'POSITIVO', 'NO_APLICA'];

type Props = {
  hermanos: HermanoBorrador[];
  especie: Especie;
  edadComun: string;
  onCambio: (hermanos: HermanoBorrador[]) => void;
  onFechasValidas: (id: string, validas: boolean) => void;
};

/** Una ficha por integrante: cada animal tiene su propio informe, no se copia la salud de otro. */
export function FichasHermanos({ hermanos, especie, edadComun, onCambio, onFechasValidas }: Props) {
  const [abierta, setAbierta] = useState<string | null>(hermanos[0]?.id ?? null);
  const cambiar = (id: string, cambios: Partial<HermanoBorrador>) =>
    onCambio(hermanos.map((h) => (h.id === id ? { ...h, ...cambios } : h)));

  const agregar = () => {
    const id = generarUUID();
    onCambio([...hermanos, { id, nombre: '', rolEnCamada: 'HERMANO' }]);
    setAbierta(id);
  };

  const quitar = (id: string) => {
    onFechasValidas(id, true);
    onCambio(hermanos.filter((h) => h.id !== id));
  };

  return (
    <View style={{ gap: 8 }}>
      {hermanos.map((hermano, i) => {
        const { id, nombre, ...ficha } = hermano;
        const abierto = abierta === id;
        // La foto o el rol solos no cuentan como informe clínico cargado.
        const conInforme = Object.keys(ficha).some((k) => k !== 'fotoUri' && k !== 'rolEnCamada');
        const titulo = nombre.trim() || `Animal ${i + 2}`;
        const rolLabel = ETIQUETA_ROL_CAMADA[hermano.rolEnCamada ?? 'HERMANO'];
        return (
          <View key={id} style={styles.tarjeta}>
            <Pressable
              style={styles.cabecera}
              onPress={() => setAbierta(abierto ? null : id)}
              accessibilityRole="button"
              accessibilityLabel={`Ficha de ${titulo}`}
            >
              {!!ficha.fotoUri && <Image source={{ uri: ficha.fotoUri }} style={styles.miniatura} />}
              <View style={{ flex: 1 }}>
                <Text style={styles.nombre}>
                  {titulo} · <Text style={styles.rolTag}>{rolLabel}</Text>
                </Text>
                <Text style={[styles.resumen, !conInforme && styles.sinCargar]}>
                  {conInforme ? resumenFichaHermano(ficha, especie) : 'Ficha sin completar'}
                </Text>
              </View>
              <MaterialIcons name={abierto ? 'expand-less' : 'expand-more'} size={24} color={colors.primary} />
            </Pressable>
            {abierto && (
              <>
                <View style={styles.identidad}>
                  <FotoAnimal uri={ficha.fotoUri} onCambio={(fotoUri) => cambiar(id, { fotoUri })} etiqueta="del animal">
                    <Text style={styles.label}>Nombre *</Text>
                    <TextInput
                      style={styles.input}
                      value={nombre}
                      onChangeText={(texto) => cambiar(id, { nombre: texto })}
                      placeholder="Ej: Lolo"
                      placeholderTextColor={colors.placeholder}
                      autoCapitalize="words"
                    />
                  </FotoAnimal>
                </View>
                <Ficha
                  clave={id}
                  especie={especie}
                  edadComun={edadComun}
                  ficha={ficha}
                  onCambio={(cambios) => cambiar(id, cambios)}
                  onFechasValidas={onFechasValidas}
                />
                <Pressable style={styles.quitar} onPress={() => quitar(id)} accessibilityRole="button">
                  <MaterialIcons name="delete-outline" size={18} color={colors.urgente} />
                  <Text style={styles.quitarTexto}>Quitar a {titulo}</Text>
                </Pressable>
              </>
            )}
          </View>
        );
      })}
      <Pressable style={styles.agregar} onPress={agregar} accessibilityRole="button">
        <MaterialIcons name="add" size={20} color={colors.primary} />
        <Text style={styles.agregarTexto}>Agregar otro animal</Text>
      </Pressable>
    </View>
  );
}

function Ficha({
  clave,
  especie,
  edadComun,
  ficha,
  onCambio,
  onFechasValidas,
}: {
  clave: string;
  especie: Especie;
  edadComun: string;
  ficha: FichaHermano;
  onCambio: (cambios: FichaHermano) => void;
  onFechasValidas: (clave: string, validas: boolean) => void;
}) {
  // La tarjeta de desparasitación vacía lo escrito si esta función cambia en cada dibujo.
  const validar = useCallback((validas: boolean) => onFechasValidas(clave, validas), [clave, onFechasValidas]);
  const gravedad = ficha.gravedadClinica ?? 'MODERADA';
  const vulnerabilidad = ficha.vulnerabilidad ?? 'ESTABLE';
  const castrado = ficha.castrado ?? 'PENDIENTE';
  const virales = ficha.virales ?? 'PENDIENTE';

  return (
    <View style={styles.cuerpo}>
      <Text style={styles.label}>Edad estimada</Text>
      <TextInput
        style={styles.input}
        value={ficha.edadEstimada ?? edadComun}
        onChangeText={(edadEstimada) => onCambio({ edadEstimada })}
        placeholder="Ej: 45 días"
        placeholderTextColor={colors.placeholder}
      />

      <Opciones
        titulo="Gravedad clínica"
        opciones={GRAVEDADES}
        valor={gravedad}
        onElegir={(v) => onCambio({ gravedadClinica: v === gravedad ? 'MODERADA' : v })}
      />
      <Opciones
        titulo="Vulnerabilidad"
        opciones={VULNERABILIDADES}
        valor={vulnerabilidad}
        onElegir={(v) => onCambio({ vulnerabilidad: v === vulnerabilidad ? 'ESTABLE' : v })}
      />
      <Opciones
        titulo="Castración"
        opciones={CASTRACION.map((o) => [o, ETIQUETA_CASTRACION[o]])}
        valor={castrado}
        onElegir={(v) => onCambio({ castrado: v === castrado ? 'PENDIENTE' : v })}
      />
      {especie === 'Gato' ? (
        <Opciones
          titulo="Test VIF / ViLeF"
          opciones={VIRALES.map((o) => [o, ETIQUETA_VIRALES[o]])}
          valor={virales}
          onElegir={(v) => onCambio({ virales: v === virales ? 'PENDIENTE' : v })}
        />
      ) : (
        testsPorEspecie(especie).map((test) => {
          const actual = ficha.resultadosTests?.[test.id] ?? 'PENDIENTE';
          return (
            <Opciones
              key={test.id}
              titulo={test.nombre}
              opciones={RESULTADOS.map((o) => [o, ETIQUETA_RESULTADO_TEST[o]])}
              valor={actual}
              onElegir={(v) =>
                onCambio({ resultadosTests: { ...ficha.resultadosTests, [test.id]: v === actual ? 'PENDIENTE' : v } })
              }
            />
          );
        })
      )}

      <PlanDesparasitacionCard
        fechaPrimera={ficha.fechaPrimeraDesparasitacion}
        fechaSegunda={ficha.fechaSegundaDesparasitacion}
        onChangePrimera={(fechaPrimeraDesparasitacion) => onCambio({ fechaPrimeraDesparasitacion })}
        onChangeSegunda={(fechaSegundaDesparasitacion) => onCambio({ fechaSegundaDesparasitacion })}
        onValidityChange={validar}
        titulo="Desparasitación (opcional)"
      />

      <Text style={styles.label}>Estado visible al rescatarlo</Text>
      <TextInput
        style={styles.input}
        value={ficha.estadoVisible ?? ''}
        onChangeText={(estadoVisible) => onCambio({ estadoVisible })}
        placeholder="Ej: Desnutrido, sin lesiones"
        placeholderTextColor={colors.placeholder}
      />
      <Text style={styles.label}>Personalidad</Text>
      <TextInput
        style={styles.input}
        value={ficha.personalidad ?? ''}
        onChangeText={(personalidad) => onCambio({ personalidad })}
        placeholder="Ej: Mimoso, asustadizo"
        placeholderTextColor={colors.placeholder}
      />
    </View>
  );
}

function Opciones<T extends string>({
  titulo,
  opciones,
  valor,
  onElegir,
}: {
  titulo: string;
  opciones: [T, string][];
  valor: T;
  onElegir: (v: T) => void;
}) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{titulo}</Text>
      <View style={styles.fila}>
        {opciones.map(([clave, texto]) => (
          <Pressable key={clave} style={[styles.chip, valor === clave && styles.chipActivo]} onPress={() => onElegir(clave)}>
            <Text style={[styles.chipTexto, valor === clave && styles.chipTextoActivo]}>{texto}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: { borderRadius: 12, borderWidth: 1, borderColor: colors.surfaceChip, overflow: 'hidden' },
  cabecera: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: colors.surfaceCard },
  miniatura: { width: 40, height: 40, borderRadius: 8 },
  identidad: { padding: 12, paddingBottom: 0 },
  quitar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48 },
  quitarTexto: { fontFamily: fonts.semibold, fontSize: 13, color: colors.urgente },
  agregar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minHeight: 48, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.primary },
  agregarTexto: { fontFamily: fonts.bold, fontSize: 14, color: colors.primary },
  nombre: { fontFamily: fonts.bold, fontSize: 15, color: colors.text },
  rolTag: { fontFamily: fonts.semibold, fontSize: 13, color: colors.primary },
  resumen: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted },
  sinCargar: { color: colors.atencionText },
  cuerpo: { gap: 10, padding: 12 },
  label: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.surfaceChip, fontFamily: fonts.regular, fontSize: 15, color: colors.text },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.surfaceChip },
  chipActivo: { backgroundColor: colors.primary },
  chipTexto: { fontFamily: fonts.semibold, fontSize: 13, color: colors.textMuted },
  chipTextoActivo: { color: colors.onPrimary },
});
