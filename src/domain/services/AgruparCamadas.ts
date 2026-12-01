import {
  Caso,
  ETIQUETA_CASTRACION,
  ETIQUETA_ESTADO,
  ETIQUETA_GRAVEDAD,
  ETIQUETA_RESULTADO_TEST,
  ETIQUETA_VIRALES,
  especieLegible,
  prioridadDeCaso,
  testsPorEspecie,
  UMBRAL_URGENTE_DIAS,
  Urgencia,
} from '../models/Caso';
import { formatoFechaCorta, nombreDeCamada } from '../models/Rescate';

export type RolEnGrupoVisible = 'Mamá' | 'Papá' | 'Cría' | 'Hermano/a';

export type IntegranteCamada = {
  caso: Caso;
  rol: RolEnGrupoVisible;
  urgencia: Urgencia;
  motivoUrgencia: string;
  activo: boolean;
};

export type GrupoCamada = {
  id: string;
  nombre: string;
  esCamadaConNombre: boolean;
  especieResumen: string;
  barrioResumen: string;
  transitoResumen: string;
  integrantes: IntegranteCamada[];
  total: number;
  activos: number;
  enTransito: number;
  enClinica: number;
  enAdopcion: number;
  preAdoptado: number;
  adoptados: number;
  fallecidos: number;
  urgenciaMaxima: Urgencia | null;
  ultimaActualizacion: number;
};

const ORDEN_URGENCIA: Record<Urgencia, number> = { urgente: 0, atencion: 1, aldia: 2 };

const RELACIONES_FAMILIA = new Set([
  'MAMA_DE',
  'PAPA_DE',
  'HIJO_DE',
  'HIJA_DE',
  'HERMANO_DE',
  'HERMANA_DE',
  'CAMADA_DE',
]);

function esCerrado(c: Caso): boolean {
  return c.estadoCaso === 'ADOPTADO' || c.estadoCaso === 'FALLECIDO';
}

function inferirRolEnGrupo(caso: Caso, todos: Caso[]): RolEnGrupoVisible {
  const todasRel = todos.flatMap((c) => c.relaciones ?? []);
  const salientes = caso.relaciones ?? [];

  if (salientes.some((r) => r.casoOrigenId === caso.id && r.tipoRelacion === 'MAMA_DE')) return 'Mamá';
  if (todasRel.some((r) => r.casoDestinoId === caso.id && (r.tipoRelacion === 'HIJO_DE' || r.tipoRelacion === 'HIJA_DE'))) {
    // Si alguien es hijo de este caso, podría ser Mamá o Papá; si no hay más pista queda como Mamá/Papá vía relación.
    return 'Mamá';
  }
  if (salientes.some((r) => r.casoOrigenId === caso.id && r.tipoRelacion === 'PAPA_DE')) return 'Papá';

  if (
    salientes.some((r) => r.casoOrigenId === caso.id && (r.tipoRelacion === 'HIJO_DE' || r.tipoRelacion === 'HIJA_DE')) ||
    todasRel.some((r) => r.casoDestinoId === caso.id && (r.tipoRelacion === 'MAMA_DE' || r.tipoRelacion === 'PAPA_DE'))
  ) {
    return 'Cría';
  }

  return 'Hermano/a';
}

/**
 * Agrupa animales por camada o vínculo familiar (madre, padre o hermanos),
 * incluyendo activos, adoptados y fallecidos para mantener la historia completa.
 * Los registros de animales únicos independientes quedan excluidos.
 */
export function agruparCamadasYFamilias(
  casos: Caso[],
  umbralDias: number = UMBRAL_URGENTE_DIAS
): GrupoCamada[] {
  if (!casos.length) return [];

  const porId = new Map(casos.map((c) => [c.id, c]));
  const adyacencia = new Map<string, Set<string>>();
  for (const c of casos) adyacencia.set(c.id, new Set());

  const conectar = (a: string, b: string) => {
    if (a === b || !adyacencia.has(a) || !adyacencia.has(b)) return;
    adyacencia.get(a)!.add(b);
    adyacencia.get(b)!.add(a);
  };

  // 1. Conectar por relaciones directas entre casos (padre, madre, hijo, hermano, camada).
  for (const c of casos) {
    for (const rel of c.relaciones ?? []) {
      if (!RELACIONES_FAMILIA.has(rel.tipoRelacion)) continue;
      if (rel.casoDestinoId && porId.has(rel.casoDestinoId)) {
        conectar(rel.casoOrigenId, rel.casoDestinoId);
      }
    }
  }

  // 2. Conectar por nombre de camada compartido (CAMADA_DE sin casoDestinoId).
  const porNombreCamada = new Map<string, { nombreOriginal: string; ids: string[] }>();
  for (const c of casos) {
    const nombre = nombreDeCamada(c);
    if (!nombre) continue;
    const clave = nombre.trim().toLowerCase();
    const entry = porNombreCamada.get(clave) ?? { nombreOriginal: nombre.trim(), ids: [] };
    entry.ids.push(c.id);
    porNombreCamada.set(clave, entry);
  }
  for (const { ids } of porNombreCamada.values()) {
    for (let i = 1; i < ids.length; i++) {
      conectar(ids[0], ids[i]);
    }
  }

  // 3. Extraer componentes conexas. Solo entran grupos con >= 2 animales (excluye animales únicos).
  const visitados = new Set<string>();
  const grupos: GrupoCamada[] = [];

  for (const c of casos) {
    if (visitados.has(c.id)) continue;
    const cola = [c.id];
    const idsComponente: string[] = [];
    visitados.add(c.id);

    while (cola.length) {
      const actual = cola.shift()!;
      idsComponente.push(actual);
      for (const vecino of adyacencia.get(actual) ?? []) {
        if (!visitados.has(vecino)) {
          visitados.add(vecino);
          cola.push(vecino);
        }
      }
    }

    if (idsComponente.length < 2) continue;

    const miembros = idsComponente.map((id) => porId.get(id)!);
    const nombresCamada = miembros.map(nombreDeCamada).filter((n): n is string => !!n);
    const esCamadaConNombre = nombresCamada.length > 0;

    const integrantes: IntegranteCamada[] = miembros
      .map((m) => {
        const activo = !esCerrado(m);
        const prio = prioridadDeCaso(m, umbralDias);
        return {
          caso: m,
          rol: inferirRolEnGrupo(m, miembros),
          urgencia: prio.urgencia,
          motivoUrgencia: prio.motivoUrgencia,
          activo,
        };
      })
      .sort((a, b) => {
        if (a.activo !== b.activo) return a.activo ? -1 : 1;
        if (a.activo && b.activo) {
          const diffUrg = ORDEN_URGENCIA[a.urgencia] - ORDEN_URGENCIA[b.urgencia];
          if (diffUrg !== 0) return diffUrg;
        }
        const ordenRol: Record<RolEnGrupoVisible, number> = { 'Mamá': 0, 'Papá': 1, 'Cría': 2, 'Hermano/a': 3 };
        const diffRol = ordenRol[a.rol] - ordenRol[b.rol];
        if (diffRol !== 0) return diffRol;
        return a.caso.nombreProvisorio.localeCompare(b.caso.nombreProvisorio, 'es');
      });

    const referencia =
      integrantes.find((i) => i.rol === 'Mamá' || i.rol === 'Papá')?.caso ?? integrantes[0].caso;
    const nombreGrupo = esCamadaConNombre
      ? nombresCamada[0]
      : `Familia de ${referencia.nombreProvisorio}`;

    const especies = [...new Set(miembros.map((m) => especieLegible(m)))];
    const barrios = [...new Set(miembros.map((m) => m.barrio.trim()).filter(Boolean))];
    const transitos = [...new Set(miembros.filter((m) => !esCerrado(m)).map((m) => m.transito.nombre.trim()).filter(Boolean))];

    const activosLista = integrantes.filter((i) => i.activo);
    const urgenciaMaxima = activosLista.length
      ? activosLista.reduce<Urgencia>(
          (max, item) => (ORDEN_URGENCIA[item.urgencia] < ORDEN_URGENCIA[max] ? item.urgencia : max),
          'aldia'
        )
      : null;

    grupos.push({
      id: esCamadaConNombre ? `camada:${nombreGrupo.trim().toLowerCase()}` : `familia:${miembros.map((m) => m.id).sort().join(':')}`,
      nombre: nombreGrupo,
      esCamadaConNombre,
      especieResumen: especies.join(' / '),
      barrioResumen: barrios[0] ?? 'Sin barrio',
      transitoResumen: transitos.join(', ') || 'Sin tránsito activo',
      integrantes,
      total: integrantes.length,
      activos: activosLista.length,
      enTransito: miembros.filter((m) => m.estadoCaso === 'EN_TRANSITO').length,
      enClinica: miembros.filter((m) => m.estadoCaso === 'EN_CLINICA').length,
      enAdopcion: miembros.filter((m) => m.estadoCaso === 'EN_ADOPCION').length,
      preAdoptado: miembros.filter((m) => m.estadoCaso === 'PRE_ADOPTADO').length,
      adoptados: miembros.filter((m) => m.estadoCaso === 'ADOPTADO').length,
      fallecidos: miembros.filter((m) => m.estadoCaso === 'FALLECIDO').length,
      urgenciaMaxima,
      ultimaActualizacion: Math.max(...miembros.map((m) => m.updatedAt || m.fechaRescate)),
    });
  }

  return grupos.sort((a, b) => {
    const aActivo = a.activos > 0;
    const bActivo = b.activos > 0;
    if (aActivo !== bActivo) return aActivo ? -1 : 1;
    if (a.urgenciaMaxima && b.urgenciaMaxima) {
      const diff = ORDEN_URGENCIA[a.urgenciaMaxima] - ORDEN_URGENCIA[b.urgenciaMaxima];
      if (diff !== 0) return diff;
    }
    return b.ultimaActualizacion - a.ultimaActualizacion;
  });
}

/** Genera un informe en texto con el resumen de la camada y la ficha individual de cada integrante. */
export function generarInformeCamadaTexto(camada: GrupoCamada): string {
  const lineas: string[] = [
    `CAMADA / FAMILIA: ${camada.nombre} (${camada.especieResumen})`,
    `Barrio: ${camada.barrioResumen} · Total histórico: ${camada.total} (${camada.activos} activos, ${camada.adoptados} adoptados${camada.fallecidos ? `, ${camada.fallecidos} fallecidos` : ''})`,
    '',
  ];

  for (const { caso: c, rol, activo, motivoUrgencia } of camada.integrantes) {
    const estado = ETIQUETA_ESTADO[c.estadoCaso] || c.estadoCaso;
    const tests =
      c.especie === 'Gato'
        ? `Virales: ${ETIQUETA_VIRALES[c.sanidad.virales]}`
        : testsPorEspecie(c.especie)
            .map((t) => {
              const r = c.testsAnimal?.find((x) => x.testId === t.id)?.resultado ?? 'PENDIENTE';
              return `${t.nombre.split(' ')[0]}: ${ETIQUETA_RESULTADO_TEST[r]}`;
            })
            .join(', ');

    const detalleSalud = [
      `Gravedad: ${ETIQUETA_GRAVEDAD[c.gravedadClinica]}`,
      `Castración: ${ETIQUETA_CASTRACION[c.sanidad.castrado]}`,
      tests,
      c.fechaUltimaRevision ? `Últ. rev: ${formatoFechaCorta(c.fechaUltimaRevision)}` : null,
    ]
      .filter(Boolean)
      .join(' · ');

    lineas.push(`• ${c.nombreProvisorio} [${rol}] — ${estado}${activo ? ` (${motivoUrgencia})` : ''}`);
    lineas.push(`  Edad: ${c.edadEstimada} · ${detalleSalud}`);
    if (c.transito.nombre) {
      lineas.push(`  Tránsito: ${c.transito.nombre}${c.transito.telefono ? ` (${c.transito.telefono})` : ''}`);
    }
  }

  return lineas.join('\n');
}
