// Borrador para el formulario de alta (Nuevo rescate).
// Los datos provisorios se van completando en los pasos del asistente y
// se convierten en un Caso al momento de persistir en SQLite.

import {
  Caso,
  Especie,
  EstadoCastracion,
  EstadoVirales,
  GravedadClinica,
  ResultadoTestViral,
  TipoRelacionAnimal,
  Vulnerabilidad,
} from './Caso';

export type Coordenadas = { latitud: number; longitud: number };

/** Lo que se carga animal por animal: no se hereda del hermano. */
export type FichaHermano = {
  fotoUri?: string | null;
  edadEstimada?: string;
  gravedadClinica?: GravedadClinica;
  vulnerabilidad?: Vulnerabilidad;
  castrado?: EstadoCastracion;
  virales?: EstadoVirales;
  resultadosTests?: Record<string, ResultadoTestViral>;
  fechaPrimeraDesparasitacion?: number | null;
  fechaSegundaDesparasitacion?: number | null;
  estadoVisible?: string;
  personalidad?: string;
};

export const claveHermano = (nombre: string) => nombre.trim().toLowerCase();

export type HermanoBorrador = FichaHermano & { id: string; nombre: string };

/** Cada hermano necesita un nombre propio, distinto del resto y del primero. */
export function problemaConHermanos(
  b: Pick<BorradorRescate, 'nombreProvisorio' | 'hermanos' | 'camada'>
): string | null {
  const hermanos = b.hermanos ?? [];
  if (b.camada !== undefined && !hermanos.length) return 'Una camada tiene al menos 2 animales: agregá otro.';
  if (hermanos.some((h) => !h.nombre.trim())) return 'Ponele nombre a cada animal, o quitalo.';
  const nombres = [b.nombreProvisorio, ...hermanos.map((h) => h.nombre)].map(claveHermano).filter(Boolean);
  return new Set(nombres).size < nombres.length ? 'Hay dos animales con el mismo nombre.' : null;
}

export interface BorradorRelacion {
  tipoRelacion: TipoRelacionAnimal;
  casoDestinoId?: string | null;
  nombreDestino: string;
}

export interface BorradorRescate {
  fotoUri?: string | null;
  nombreProvisorio: string;
  cantidadAnimales: number;
  especie: Especie | null;
  especieDetalle?: string;
  edadEstimada: string;
  historiaOrigen: string;
  personalidad: string;
  estadoVisible: string;
  barrio: string;
  coordenadas?: Coordenadas | null;
  quienSigueCaso: string;
  coordinadorId?: string | null;
  transitoNombre: string;
  transitoTelefono: string;
  transitoCorreo?: string;
  castrado: EstadoCastracion;
  virales: EstadoVirales;
  resultadosTests?: Record<string, ResultadoTestViral>;
  relacionesIniciales?: BorradorRelacion[];
  fechaPrimeraDesparasitacion?: number | null;
  fechaSegundaDesparasitacion?: number | null;
  gravedadClinica: GravedadClinica;
  vulnerabilidad: Vulnerabilidad;
  esUrgente: boolean;
  /** Nombre de la camada. Sin definir = rescate de un solo animal. */
  camada?: string;
  /** Hermanos agregados en la ficha, cada uno con su informe: se crea un caso por cada uno. */
  hermanos?: HermanoBorrador[];
}


export const borradorVacio = (): BorradorRescate => ({
  fotoUri: null,
  nombreProvisorio: '',
  cantidadAnimales: 1,
  especie: 'Gato',
  especieDetalle: '',
  edadEstimada: '',
  historiaOrigen: '',
  personalidad: '',
  estadoVisible: '',
  barrio: '',
  coordenadas: null,
  quienSigueCaso: 'Cami',
  coordinadorId: null,
  transitoNombre: '',
  transitoTelefono: '',
  transitoCorreo: '',
  castrado: 'PENDIENTE',
  virales: 'PENDIENTE',
  resultadosTests: {},
  relacionesIniciales: [],
  fechaPrimeraDesparasitacion: null,
  fechaSegundaDesparasitacion: null,
  gravedadClinica: 'MODERADA',
  vulnerabilidad: 'ESTABLE',
  esUrgente: false,
});

// ─── Validaciones del asistente ───

export function faltantesDelRescate(b: BorradorRescate): string[] {
  const faltan: string[] = [];
  if (b.camada !== undefined && !b.camada.trim()) faltan.push('el nombre de la camada');
  if (!b.nombreProvisorio.trim()) faltan.push('el nombre provisorio');
  if (!b.especie) faltan.push('la especie');
  if (b.especie === 'Otro' && !b.especieDetalle?.trim()) faltan.push('qué animal doméstico es');
  if (!b.barrio.trim()) faltan.push('el barrio del rescate');
  return faltan;
}

export function formatoFecha(d: Date): string {
  return d.toLocaleDateString('es-AR', { day: '2-digit', month: 'short' });
}

/** Fecha corta "dd/mm/aa", para mostrar fechas fijas (no relativas) sin que se corten en tarjetas angostas. */
export function formatoFechaCorta(fecha: number | string | Date): string {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const aa = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${aa}`;
}

/** Igual que formatoFechaCorta, agregando la hora: "dd/mm/aa hh:mm". */
export function formatoFechaHoraCorta(fecha: number | string | Date): string {
  const d = fecha instanceof Date ? fecha : new Date(fecha);
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${formatoFechaCorta(d)} ${hh}:${min}`;
}

export { ETIQUETA_ESPECIE } from './Caso';

/** "Mora, Lolo; Coco" -> nombres limpios y sin repetir. */
export function separarNombres(texto: string): string[] {
  const nombres = texto.split(/[,;\n]/).map((n) => n.trim()).filter(Boolean);
  return nombres.filter((n, i) => nombres.findIndex((o) => o.toLowerCase() === n.toLowerCase()) === i);
}

/** El nombre de camada que lleva este caso, si tiene: un vínculo "Camada de" que no apunta a otro caso. */
export function nombreDeCamada(caso: Pick<Caso, 'id' | 'relaciones'>): string | null {
  const propia = caso.relaciones?.find(
    (r) => r.casoOrigenId === caso.id && r.tipoRelacion === 'CAMADA_DE' && !r.casoDestinoId
  );
  return propia?.nombreDestino ?? null;
}

/** Las camadas con nombre que ya existen, sin repetir. */
export function camadasConNombre(casos: Pick<Caso, 'id' | 'relaciones'>[]): string[] {
  return [...new Set(casos.map(nombreDeCamada).filter((n): n is string => !!n))].sort();
}

/**
 * Un borrador por hermano, con lo que la camada comparte (lugar, tránsito, coordinador, historia,
 * edad) y vinculado al caso ya guardado. La salud es de cada animal y arranca pendiente.
 */
export function borradoresDeHermanos(
  caso: Caso,
  nombres: string[],
  fichas: Record<string, FichaHermano> = {}
): BorradorRescate[] {
  return nombres.map((nombreProvisorio): BorradorRescate => ({
    ...borradorVacio(),
    nombreProvisorio,
    especie: caso.especie,
    especieDetalle: caso.especieDetalle ?? '',
    edadEstimada: caso.edadEstimada === 'Desconocida' ? '' : caso.edadEstimada,
    historiaOrigen: caso.historiaOrigen,
    barrio: caso.barrio,
    coordenadas: caso.coordenadas ?? null,
    quienSigueCaso: caso.quienSigueCaso,
    coordinadorId: caso.coordinadorId ?? null,
    transitoNombre: caso.transito.nombre,
    transitoTelefono: caso.transito.telefono,
    transitoCorreo: caso.transito.correo ?? '',
    camada: nombreDeCamada(caso) ?? undefined,
    relacionesIniciales: [{ tipoRelacion: 'CAMADA_DE', casoDestinoId: caso.id, nombreDestino: caso.nombreProvisorio }],
    ...fichas[claveHermano(nombreProvisorio)],
    esUrgente: fichas[claveHermano(nombreProvisorio)]?.gravedadClinica === 'CRITICA',
  }));
}

/** Una línea para ver de un vistazo qué se cargó de cada hermano. */
export function resumenFichaHermano(ficha: FichaHermano, especie: Especie): string {
  const gravedad = { CRITICA: 'Crítica', MODERADA: 'Moderada', LEVE: 'Leve', SANA: 'Sana' }[ficha.gravedadClinica ?? 'MODERADA'];
  const castrado = { PENDIENTE: 'castración pendiente', SI: 'castrado', NO: 'sin castrar' }[ficha.castrado ?? 'PENDIENTE'];
  const tests =
    especie === 'Gato'
      ? (ficha.virales ?? 'PENDIENTE') !== 'PENDIENTE'
      : Object.values(ficha.resultadosTests ?? {}).some((r) => r !== 'PENDIENTE');
  return [gravedad, castrado, tests ? 'tests cargados' : 'tests pendientes'].join(' · ');
}
