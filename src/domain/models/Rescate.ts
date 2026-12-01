// Borrador para el formulario de alta (Nuevo rescate).
// Los datos provisorios se van completando en los pasos del asistente y
// se convierten en un Caso al momento de persistir en SQLite.

import {
  Caso,
  Especie,
  EstadoCastracion,
  EstadoVirales,
  GravedadClinica,
  RelacionAnimal,
  ResultadoTestViral,
  TipoRelacionAnimal,
  Vulnerabilidad,
} from './Caso';

export type Coordenadas = { latitud: number; longitud: number };

export type RolEnCamada = 'CRIA' | 'HERMANO' | 'MAMA' | 'PAPA';

export const OPCIONES_ROL_CAMADA: { key: RolEnCamada; label: string; desc: string }[] = [
  { key: 'CRIA', label: 'Cría', desc: 'Hijo/a de la mamá o papá del grupo' },
  { key: 'HERMANO', label: 'Hermano/a', desc: 'Hermano/a dentro de la camada' },
  { key: 'MAMA', label: 'Mamá', desc: 'Madre de las crías del grupo' },
  { key: 'PAPA', label: 'Papá', desc: 'Padre de las crías del grupo' },
];

export const ETIQUETA_ROL_CAMADA: Record<RolEnCamada, string> = {
  CRIA: 'Cría',
  HERMANO: 'Hermano/a',
  MAMA: 'Mamá',
  PAPA: 'Papá',
};

/** Lo que se carga animal por animal: no se hereda del hermano. */
export type FichaHermano = {
  fotoUri?: string | null;
  rolEnCamada?: RolEnCamada;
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

/** Cada integrante necesita un nombre propio, distinto del resto y del primero. */
export function problemaConHermanos(
  b: Pick<BorradorRescate, 'nombreProvisorio' | 'hermanos' | 'camada'>
): string | null {
  const hermanos = b.hermanos ?? [];
  if (b.camada !== undefined && !hermanos.length) return 'Una camada o grupo tiene al menos 2 animales: agregá otro.';
  if (hermanos.some((h) => !h.nombre.trim())) return 'Ponele nombre a cada animal, o quitalo.';
  const nombres = [b.nombreProvisorio, ...hermanos.map((h) => h.nombre)].map(claveHermano).filter(Boolean);
  return new Set(nombres).size < nombres.length ? 'Hay dos animales con el mismo nombre.' : null;
}

/** Valida que si se marcó Mamá o Papá en el grupo, haya al menos una Cría asociada. */
export function problemaConRolesCamada(
  b: Pick<BorradorRescate, 'camada' | 'rolEnCamada' | 'hermanos'>
): string | null {
  if (b.camada === undefined) return null;
  const roles: RolEnCamada[] = [
    b.rolEnCamada ?? 'HERMANO',
    ...(b.hermanos ?? []).map((h) => h.rolEnCamada ?? 'HERMANO'),
  ];
  const hayPadreOMadre = roles.some((r) => r === 'MAMA' || r === 'PAPA');
  const hayCria = roles.some((r) => r === 'CRIA');
  if (hayPadreOMadre && !hayCria) {
    return 'Si indicaste Mamá o Papá en el grupo, marcá al menos un animal con el rol "Cría".';
  }
  return null;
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
  /** Nombre de la camada o grupo familiar. Sin definir = rescate de un solo animal. */
  camada?: string;
  /** Rol del Animal 1 dentro de la camada o grupo familiar. */
  rolEnCamada?: RolEnCamada;
  /** Demás animales del grupo, cada uno con su ficha e informe propio. */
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

// Indica si el usuario cargó algo más allá de los valores por defecto del formulario.
// Se usa para pedir confirmación antes de descartar un borrador con datos.
export function borradorTieneDatos(b: BorradorRescate): boolean {
  const vacio = borradorVacio();
  const estaVacio = (valor: unknown) =>
    valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');

  if (b.camada?.trim()) return true;
  if (b.rolEnCamada && b.rolEnCamada !== 'HERMANO') return true;
  if (b.hermanos?.some((h) => {
    if (h.nombre.trim()) return true;
    return (Object.keys(h) as (keyof HermanoBorrador)[]).some(
      (k) => k !== 'id' && k !== 'nombre' && !estaVacio(h[k]) && (typeof h[k] !== 'object' || Object.keys(h[k] as object).length > 0)
    );
  })) {
    return true;
  }

  return (Object.keys(vacio) as (keyof BorradorRescate)[]).some((clave) => {
    const actual = b[clave];
    const inicial = vacio[clave];

    if (estaVacio(actual) && estaVacio(inicial)) return false;
    if (typeof actual === 'string' && typeof inicial === 'string') return actual.trim() !== inicial.trim();
    if (Array.isArray(actual)) return actual.length > 0;
    if (actual !== null && typeof actual === 'object') {
      if (inicial !== null && typeof inicial === 'object') {
        return Object.keys(actual).length !== Object.keys(inicial).length ||
          Object.entries(actual).some(([k, v]) => (inicial as Record<string, unknown>)[k] !== v);
      }
      return true;
    }
    return actual !== inicial;
  });
}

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
 * Un borrador por integrante, con lo que el grupo comparte (lugar, tránsito, coordinador,
 * historia, edad) y vinculado al caso ya guardado. La salud es de cada animal y arranca pendiente.
 */
export function borradoresDeHermanos(
  caso: Caso,
  nombres: string[],
  fichas: Record<string, FichaHermano> = {},
  vincularComoHermano: boolean = true
): BorradorRescate[] {
  return nombres.map((nombreProvisorio): BorradorRescate => {
    const ficha = fichas[claveHermano(nombreProvisorio)];
    const rol = ficha?.rolEnCamada ?? 'HERMANO';
    return {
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
      rolEnCamada: rol,
      relacionesIniciales: vincularComoHermano
        ? [{ tipoRelacion: 'CAMADA_DE', casoDestinoId: caso.id, nombreDestino: caso.nombreProvisorio }]
        : [],
      ...ficha,
      esUrgente: ficha?.gravedadClinica === 'CRITICA',
    };
  });
}

export type MiembroGuardado = {
  casoId: string;
  nombre: string;
  rol: RolEnCamada;
};

/**
 * Genera los vínculos reales entre los casos ya creados de una camada/grupo familiar,
 * respetando que Cría y Hermano/a son roles distintos:
 * - Mamá -> MAMA_DE cada Cría
 * - Papá -> PAPA_DE cada Cría
 * - Hermanos entre sí -> HERMANO_DE (sin convertir al padre/madre en hermano de su cría)
 * - Crías entre sí -> HERMANO_DE (cuando hay 2+ crías)
 */
export function construirRelacionesGrupo(
  miembros: MiembroGuardado[],
  nuevoId: () => string,
  ahora: number = Date.now()
): RelacionAnimal[] {
  const relaciones: RelacionAnimal[] = [];
  const mamas = miembros.filter((m) => m.rol === 'MAMA');
  const papas = miembros.filter((m) => m.rol === 'PAPA');
  const crias = miembros.filter((m) => m.rol === 'CRIA');
  const hermanos = miembros.filter((m) => m.rol === 'HERMANO');

  for (const mama of mamas) {
    for (const cria of crias) {
      relaciones.push({
        id: nuevoId(),
        casoOrigenId: mama.casoId,
        tipoRelacion: 'MAMA_DE',
        casoDestinoId: cria.casoId,
        nombreDestino: cria.nombre,
        updatedAt: ahora,
      });
    }
  }

  for (const papa of papas) {
    for (const cria of crias) {
      relaciones.push({
        id: nuevoId(),
        casoOrigenId: papa.casoId,
        tipoRelacion: 'PAPA_DE',
        casoDestinoId: cria.casoId,
        nombreDestino: cria.nombre,
        updatedAt: ahora,
      });
    }
  }

  const vincularParesHermanos = (lista: MiembroGuardado[]) => {
    for (let i = 0; i < lista.length; i++) {
      for (let j = i + 1; j < lista.length; j++) {
        relaciones.push({
          id: nuevoId(),
          casoOrigenId: lista[i].casoId,
          tipoRelacion: 'HERMANO_DE',
          casoDestinoId: lista[j].casoId,
          nombreDestino: lista[j].nombre,
          updatedAt: ahora,
        });
      }
    }
  };

  vincularParesHermanos(crias);
  vincularParesHermanos(hermanos);

  return relaciones;
}

/** Una línea para ver de un vistazo qué se cargó de cada animal del grupo. */
export function resumenFichaHermano(ficha: FichaHermano, especie: Especie): string {
  const gravedad = { CRITICA: 'Crítica', MODERADA: 'Moderada', LEVE: 'Leve', SANA: 'Sana' }[ficha.gravedadClinica ?? 'MODERADA'];
  const castrado = { PENDIENTE: 'castración pendiente', SI: 'castrado', NO: 'sin castrar' }[ficha.castrado ?? 'PENDIENTE'];
  const tests =
    especie === 'Gato'
      ? (ficha.virales ?? 'PENDIENTE') !== 'PENDIENTE'
      : Object.values(ficha.resultadosTests ?? {}).some((r) => r !== 'PENDIENTE');
  return [gravedad, castrado, tests ? 'tests cargados' : 'tests pendientes'].join(' · ');
}
