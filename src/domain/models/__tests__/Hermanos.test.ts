import { Caso } from '../Caso';
import { borradorVacio, camadasConNombre, borradoresDeHermanos, faltantesDelRescate, problemaConHermanos, separarNombres } from '../Rescate';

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

describe('Agregar hermanos', () => {
  test('separa los nombres y descarta vacíos y repetidos', () => {
    expect(separarNombres(' Lolo, Coco;;Nube, lolo, ')).toEqual(['Lolo', 'Coco', 'Nube']);
  });

  test('pide nombre propio y distinto para cada hermano', () => {
    const con = (...nombres: string[]) =>
      problemaConHermanos({ nombreProvisorio: 'Mora', hermanos: nombres.map((nombre, i) => ({ id: String(i), nombre })) });
    expect(con('Lolo', 'Coco')).toBeNull();
    expect(con('Lolo', '  ')).toContain('nombre');
    expect(con('mora')).toContain('mismo nombre');
    expect(con('Lolo', 'lolo')).toContain('mismo nombre');
  });

  test('cada hermano usa su propia ficha y no hereda la salud de otro', () => {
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

  test('los demás animales heredan el nombre de la camada', () => {
    const conCamada = {
      ...caso,
      relaciones: [
        { id: 'r1', casoOrigenId: caso.id, tipoRelacion: 'CAMADA_DE' as const, casoDestinoId: null, nombreDestino: 'Techo', updatedAt: 1 },
      ],
    };
    expect(borradoresDeHermanos(conCamada, ['Lolo'])[0].camada).toBe('Techo');
    expect(borradoresDeHermanos(caso, ['Lolo'])[0].camada).toBeUndefined();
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

  test('cada hermano copia lo compartido y queda vinculado al caso original', () => {
    const [lolo, coco] = borradoresDeHermanos(caso, ['Lolo', 'Coco']);
    expect(lolo.nombreProvisorio).toBe('Lolo');
    expect(coco.barrio).toBe('Caballito');
    expect(coco.transitoNombre).toBe('Ana');
    expect(coco.edadEstimada).toBe('45 días');
    expect(coco.castrado).toBe('PENDIENTE');
    expect(coco.relacionesIniciales).toEqual([
      { tipoRelacion: 'CAMADA_DE', casoDestinoId: 'caso-mora', nombreDestino: 'Mora' },
    ]);
  });
});
