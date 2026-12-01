import { Caso, EstadoCaso } from '../../models/Caso';
import { agruparCamadasYFamilias, generarInformeCamadaTexto } from '../AgruparCamadas';

const ahora = Date.now();

function crearCaso(id: string, nombre: string, estadoCaso: EstadoCaso = 'EN_TRANSITO', relaciones: Caso['relaciones'] = []): Caso {
  return {
    id,
    nombreProvisorio: nombre,
    cantidadAnimales: 1,
    especie: 'Gato',
    edadEstimada: '3 meses',
    historiaOrigen: 'Rescate en techo',
    personalidad: 'Sociable',
    estadoVisible: 'Sano',
    barrio: 'Caballito',
    fechaRescate: ahora - 2 * 24 * 60 * 60 * 1000,
    quienSigueCaso: 'Cami',
    transito: { nombre: 'Ana', telefono: '1155550000' },
    sanidad: { castrado: 'PENDIENTE', virales: 'PENDIENTE' },
    estadoCaso,
    gravedadClinica: 'MODERADA',
    vulnerabilidad: 'ESTABLE',
    nivelPrioridad: 'ATENCION',
    motivoUrgencia: 'Moderado',
    puntajePrioridad: 500,
    esUrgente: false,
    syncStatus: 'SYNCED',
    updatedAt: ahora,
    relaciones,
  };
}

describe('AgruparCamadasYFamilias', () => {
  test('excluye animales únicos independientes y camadas de 1 solo animal sin vínculos', () => {
    const solo = crearCaso('c-solo', 'Michi');
    const falsoGrupo = crearCaso('c-falso', 'Sombra', 'EN_TRANSITO', [
      { id: 'r1', casoOrigenId: 'c-falso', tipoRelacion: 'CAMADA_DE', casoDestinoId: null, nombreDestino: 'Sola', updatedAt: ahora },
    ]);

    expect(agruparCamadasYFamilias([solo, falsoGrupo])).toEqual([]);
  });

  test('incluye adoptados y fallecidos para mantener la historia completa de la camada', () => {
    const lolo = crearCaso('c-lolo', 'Lolo', 'EN_TRANSITO', [
      { id: 'r1', casoOrigenId: 'c-lolo', tipoRelacion: 'CAMADA_DE', casoDestinoId: null, nombreDestino: 'Techo', updatedAt: ahora },
    ]);
    const coco = crearCaso('c-coco', 'Coco', 'ADOPTADO', [
      { id: 'r2', casoOrigenId: 'c-coco', tipoRelacion: 'CAMADA_DE', casoDestinoId: null, nombreDestino: 'techo', updatedAt: ahora },
    ]);
    const nube = crearCaso('c-nube', 'Nube', 'FALLECIDO', [
      { id: 'r3', casoOrigenId: 'c-nube', tipoRelacion: 'CAMADA_DE', casoDestinoId: null, nombreDestino: 'Techo', updatedAt: ahora },
    ]);

    const grupos = agruparCamadasYFamilias([lolo, coco, nube]);
    expect(grupos).toHaveLength(1);
    expect(grupos[0].total).toBe(3);
    expect(grupos[0].activos).toBe(1);
    expect(grupos[0].adoptados).toBe(1);
    expect(grupos[0].fallecidos).toBe(1);

    const texto = generarInformeCamadaTexto(grupos[0]);
    expect(texto).toContain('Lolo');
    expect(texto).toContain('Coco');
    expect(texto).toContain('Adoptado');
    expect(texto).toContain('Nube');
    expect(texto).toContain('Fallecido');
  });

  test('agrupa relaciones de padre o madre con sus crías y distingue roles', () => {
    const pepe = crearCaso('c-pepe', 'Pepe', 'EN_TRANSITO', [
      { id: 'rp', casoOrigenId: 'c-pepe', tipoRelacion: 'PAPA_DE', casoDestinoId: 'c-nube', nombreDestino: 'Nube', updatedAt: ahora },
    ]);
    const nube = crearCaso('c-nube', 'Nube', 'ADOPTADO');

    const grupos = agruparCamadasYFamilias([pepe, nube]);
    expect(grupos).toHaveLength(1);
    expect(grupos[0].nombre).toBe('Familia de Pepe');
    expect(grupos[0].integrantes.find((i) => i.caso.id === 'c-pepe')?.rol).toBe('Papá');
    expect(grupos[0].integrantes.find((i) => i.caso.id === 'c-nube')?.rol).toBe('Cría');
  });
});
