import { Caso } from '../Caso';
import {
  borradorTieneDatos,
  borradorVacio,
  borradoresDeHermanos,
  camadasConNombre,
  construirRelacionesGrupo,
  faltantesDelRescate,
  problemaConHermanos,
  problemaConRolesCamada,
  separarNombres,
} from '../Rescate';

const caso = {
  id: 'caso-mora',
  nombreProvisorio: 'Mora',
  especie: 'Gato',
  edadEstimada: '45 días',
  historiaOrigen: 'Techo',
  barrio: 'Caballito',
  quienSigueCaso: 'Cami',
  transito: { nombre: 'Ana', telefono: '11' },
  vulnerabilidad: 'ESTABLE',
} as Caso;

describe('Camadas, roles y hermanos', () => {
  test('separa los nombres y descarta vacíos y repetidos', () => {
    expect(separarNombres(' Lolo, Coco;;Nube, lolo, ')).toEqual(['Lolo', 'Coco', 'Nube']);
  });

  test('pide nombre propio y distinto para cada integrante', () => {
    const con = (...nombres: string[]) =>
      problemaConHermanos({ nombreProvisorio: 'Mora', hermanos: nombres.map((nombre, i) => ({ id: String(i), nombre })) });
    expect(con('Lolo', 'Coco')).toBeNull();
    expect(con('Lolo', '  ')).toContain('nombre');
    expect(con('mora')).toContain('mismo nombre');
    expect(con('Lolo', 'lolo')).toContain('mismo nombre');
  });

  test('cada integrante usa su propia ficha y no hereda la salud de otro', () => {
    const [lolo, coco] = borradoresDeHermanos(caso, ['Lolo', 'Coco'], {
      lolo: { gravedadClinica: 'CRITICA', virales: 'NEGATIVO', edadEstimada: '2 meses' },
    });
    expect(lolo.virales).toBe('NEGATIVO');
    expect(lolo.esUrgente).toBe(true);
    expect(lolo.edadEstimada).toBe('2 meses');
    expect(coco.virales).toBe('PENDIENTE');
    expect(coco.gravedadClinica).toBe('MODERADA');
    expect(coco.esUrgente).toBe(false);
  });

  test('una camada pide nombre y al menos dos animales', () => {
    expect(problemaConHermanos({ nombreProvisorio: 'Mora', camada: 'Techo', hermanos: [] })).toContain('al menos 2');
    expect(faltantesDelRescate({ ...borradorVacio(), camada: ' ' })).toContain('el nombre de la camada');
    expect(faltantesDelRescate(borradorVacio())).not.toContain('el nombre de la camada');
  });

  test('valida que si hay Mamá o Papá exista al menos una Cría y separa Cría de Hermano/a', () => {
    expect(
      problemaConRolesCamada({
        camada: 'Techo',
        rolEnCamada: 'PAPA',
        hermanos: [{ id: '1', nombre: 'Nube', rolEnCamada: 'HERMANO' }],
      })
    ).toContain('Cría');

    expect(
      problemaConRolesCamada({
        camada: 'Techo',
        rolEnCamada: 'PAPA',
        hermanos: [{ id: '1', nombre: 'Nube', rolEnCamada: 'CRIA' }],
      })
    ).toBeNull();

    let seq = 0;
    const rels = construirRelacionesGrupo(
      [
        { casoId: 'c-pepe', nombre: 'Pepe', rol: 'PAPA' },
        { casoId: 'c-nube', nombre: 'Nube', rol: 'CRIA' },
        { casoId: 'c-toby', nombre: 'Toby', rol: 'HERMANO' },
      ],
      () => `r-${++seq}`,
      100
    );

    expect(rels).toEqual([
      {
        id: 'r-1',
        casoOrigenId: 'c-pepe',
        tipoRelacion: 'PAPA_DE',
        casoDestinoId: 'c-nube',
        nombreDestino: 'Nube',
        updatedAt: 100,
      },
    ]);
  });

  test('borradorTieneDatos ignora borrador vacío incluso en modo camada sin cargar datos', () => {
    expect(borradorTieneDatos(borradorVacio())).toBe(false);
    expect(
      borradorTieneDatos({
        ...borradorVacio(),
        camada: '',
        hermanos: [{ id: '1', nombre: '' }],
      })
    ).toBe(false);
    expect(
      borradorTieneDatos({
        ...borradorVacio(),
        camada: 'Los del techo',
        hermanos: [{ id: '1', nombre: '' }],
      })
    ).toBe(true);
  });

  test('lista cada camada con nombre una sola vez', () => {
    const en = (id: string, camada: string) => ({
      id,
      relaciones: [
        { id: `r${id}`, casoOrigenId: id, tipoRelacion: 'CAMADA_DE' as const, casoDestinoId: null, nombreDestino: camada, updatedAt: 1 },
      ],
    });
    expect(camadasConNombre([en('a', 'Techo'), en('b', 'Techo'), en('c', 'Plaza'), caso])).toEqual(['Plaza', 'Techo']);
  });
});
