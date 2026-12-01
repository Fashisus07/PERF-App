import { Clinica, conHora, SolicitudTurno, sumarDias, Turno } from '../../domain/models/Turno';

export const clinicasMock: Clinica[] = [
  {
    id: 'patitas',
    nombre: 'Clínica Veterinaria Patitas',
    medico: 'Dr. Gabriel Rossi',
    barrio: 'Balvanera',
    direccion: 'Av. Rivadavia 2840',
    telefono: '+541143210000',
    distancia: 'A 12 cuadras de la base',
    abierto: true,
    tipo: 'consultorio',
    horarios: ['09:00', '10:30', '12:00', '15:30', '17:00', '18:30'],
    diasAtencion: ['lun', 'mar', 'mie', 'jue', 'vie', 'sab'],
  },
  {
    id: 'central',
    nombre: 'Hospital Veterinario Central',
    medico: 'Dra. Laura Méndez',
    barrio: 'Almagro',
    direccion: 'San Juan y Boedo',
    telefono: '+541143220000',
    detalle: 'Guardia 24 hs',
    distancia: 'A 25 cuadras de la base',
    abierto: true,
    tipo: 'hospital',
    horarios: ['08:30', '10:30', '13:00', '16:00', '19:00'],
    diasAtencion: ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'],
  },
  {
    id: 'zoonosis',
    nombre: 'Centro Quirúrgico Zoonosis Sanitario',
    barrio: 'Parque Chacabuco',
    direccion: 'Av. Eva Perón 1200',
    telefono: '+541143230000',
    abierto: false,
    tipo: 'quirurgico',
    horarios: ['09:00', '10:30', '11:30', '14:00'],
    diasAtencion: ['lun', 'mie', 'vie'],
  },
];

const hoy = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export const IDS_TURNOS_MOCK_ANTERIORES = [
  't-1',
  't-2',
  't-3',
  't-4',
  '20000000-0000-4000-8000-000000000001',
  '20000000-0000-4000-8000-000000000002',
  '20000000-0000-4000-8000-000000000003',
  '20000000-0000-4000-8000-000000000004',
  '20000000-0000-4000-8000-000000000005',
];

// Turnos de ejemplo relativos a "hoy", apuntando a casos activos (de camadas e independientes).
export function turnosIniciales(): Turno[] {
  const h = hoy();
  return [
    {
      id: '50000000-0000-4000-8000-000000000001',
      casoId: '40000000-0000-4000-8000-000000000002', // Lolo (Los del techo)
      centroVeterinarioId: 'central',
      fechaHora: conHora(h, '10:30').getTime(),
      motivo: 'Control respiratorio y nebulización',
      recordatorioMinutos: 120,
      cumplido: false,
      syncStatus: 'SYNCED',
      updatedAt: Date.now(),
    },
    {
      id: '50000000-0000-4000-8000-000000000002',
      casoId: '40000000-0000-4000-8000-000000000016', // Oreo (VIF positivo)
      centroVeterinarioId: 'patitas',
      fechaHora: conHora(h, '17:00').getTime(),
      motivo: 'Drenaje de absceso y hemograma VIF',
      recordatorioMinutos: 120,
      cumplido: false,
      syncStatus: 'SYNCED',
      updatedAt: Date.now(),
    },
    {
      id: '50000000-0000-4000-8000-000000000003',
      casoId: '40000000-0000-4000-8000-000000000001', // Mora (Mamá Los del techo)
      centroVeterinarioId: 'zoonosis',
      fechaHora: conHora(sumarDias(h, 2), '10:30').getTime(),
      motivo: 'Castración post-destete',
      recordatorioMinutos: 1440,
      cumplido: false,
      syncStatus: 'SYNCED',
      updatedAt: Date.now(),
    },
    {
      id: '50000000-0000-4000-8000-000000000004',
      casoId: '40000000-0000-4000-8000-000000000008', // Chispita (Parque Centenario)
      centroVeterinarioId: 'patitas',
      fechaHora: conHora(sumarDias(h, 3), '15:30').getTime(),
      motivo: 'Control gastrointestinal y test moquillo',
      recordatorioMinutos: 1440,
      cumplido: false,
      syncStatus: 'SYNCED',
      updatedAt: Date.now(),
    },
    {
      id: '50000000-0000-4000-8000-000000000005',
      casoId: '40000000-0000-4000-8000-000000000015', // Simón (Lactante independiente)
      centroVeterinarioId: 'central',
      fechaHora: conHora(sumarDias(h, 4), '10:30').getTime(),
      motivo: 'Control pediátrico de peso y 1ra desparasitación',
      recordatorioMinutos: 1440,
      cumplido: false,
      syncStatus: 'SYNCED',
      updatedAt: Date.now(),
    },
  ];
}

export type { SolicitudTurno };
