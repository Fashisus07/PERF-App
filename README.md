# PERF Móvil 🐾

> **Aplicación móvil para la gestión de rescates de animales, seguimiento de casos clínicos, camadas y turnos veterinarios con soporte Offline First.**

Desarrollada para los voluntarios de refugios y redes de rescate animal en la vía pública (gatos, perros y otros animales domésticos). Permite registrar rescates individuales o en camada/grupo familiar en el momento, gestionar informes sanitarios independientes por animal, coordinar hogares de tránsito o atención veterinaria y mantener la continuidad operativa **incluso en zonas sin cobertura de red**.

---

## 📌 Datos del Proyecto

- **Materia:** Desarrollo de Aplicaciones I (UADE - Aula 548, Turno Noche)
- **Año / Cuatrimestre:** 2026 - 2do Cuatrimestre
- **Stack Principal:** React Native 0.86 + Expo SDK 57 + TypeScript 6.0
- **Diseño UI/UX:** Prototipo Figma *"TPO - Perf App"*
- **Integrantes del Equipo:**
  - **Mateo Mirarchi:** Arquitectura, capa de datos, base de datos SQLite y sincronización offline.
  - **Facundo Pérez Espinosa:** Diseño UI/UX, componentes visuales, stores y flujo de navegación.
  - **Tobías:** Capacidades nativas de hardware (cámara, geolocalización, notificaciones locales) y documentación.

---

## 💡 Problema y Solución

### El Problema
Los voluntarios que realizan rescates en la calle enfrentan múltiples dificultades:
- Información dispersa en grupos de mensajería (WhatsApp, Telegram), planillas de cálculo y anotaciones sueltas.
- Dificultad para priorizar casos urgentes que requieren atención veterinaria inmediata.
- Imposibilidad de seguir por separado a cada integrante de una camada o grupo familiar cuando uno se adopta, otro entra a clínica y otro sigue en tránsito.
- Pérdida u olvido de turnos médicos y controles de medicación.
- Pérdida de datos por falta de señal o conexión de datos móviles durante los operativos de rescate.

### La Solución
**PERF Móvil** proporciona una herramienta centralizada y robusta:
- **Alta Guiada Individual o en Camada/Familia:** Pregunta inicial para elegir entre rescate individual o múltiple (camada o grupo familiar con mamá/papá/crías/hermanos), **conservando `PasoFoto`** como Paso 1 (cámara con grilla/flash, galería y omitir por urgencia), fichas e informes clínicos independientes por animal y definición explícita de la relación de cada integrante (`Cría`, `Hermano/a`, `Mamá`, `Papá`) al cierre del formulario.
- **Pestaña dedicada de Camadas:** Vista específica (`Casos` · **`Camadas`** · `Turnos` · `Archivo`) que agrupa únicamente animales con vínculo de madre, padre, hermano o camada (excluyendo animales únicos independientes) e incluye el historial completo (activos, `ADOPTADO` y `FALLECIDO`), informes individuales y exportación por WhatsApp/Notas.
- **Priorización Inteligente Multicriterio:** Clasificación determinística (`URGENTE`, `ATENCION`, `AL_DIA`) combinando gravedad clínica, vulnerabilidad, tests virales/clínicos por especie y días desde la última revisión frente al umbral configurable en Ajustes.
- **Seguimiento Clínico e Historial:** Ficha completa de cada animal (castración, tests fijos por especie, peso, gestación, desparasitaciones con fecha exacta) y línea de tiempo inmutable (*append-only*).
- **Agenda Veterinaria y Notificaciones Locales:** Directorio de clínicas con días y horarios configurables por el administrador, reserva sin superposición, recordatorios configurables (30 min a 2 días) y alarmas locales en Android (`AndroidImportance.MAX`) con cancelación reactiva al cumplirse o cerrarse el caso.
- **Arquitectura Offline First Bidireccional:** Persistencia local inmediata en SQLite (`perf.db`) y `WebDatabase`, IDs UUID v4 generados en el cliente, cola de mutaciones idempotente, sincronización bidireccional por fusión de deltas (*field-level merge*) y subida de fotos en dos fases a Supabase Storage privado.

---

## 📐 Arquitectura del Software

El proyecto implementa **Clean Architecture** con separación en capas desacopladas, patrón **Offline First** y gestión de dependencias centralizada.

```
                           ┌──────────────────────────────┐
                           │    Capa de Presentación      │
                           │  Screens, Hooks, Components  │
                           └──────────────┬───────────────┘
                                          │ usa
                                          ▼
                           ┌──────────────────────────────┐
                           │       Capa de Dominio        │
                           │   Models, UseCases, Ports    │
                           └──────────────▲───────────────┘
                                          │ implementa
                                          │
                           ┌──────────────┴───────────────┐
                           │        Capa de Datos         │
                           │  SQLite, Supabase, Mappers   │
                           └──────────────────────────────┘
```

### Estructura de Directorios

```
PERF-App/
├── App.tsx                     # Punto de entrada, fuentes, notificaciones y SafeArea
├── app.json                    # Manifiesto de Expo (`PERF Móvil` / `org.perf.movil`)
├── index.ts                    # Registro raíz de Expo
├── jest.config.js              # Configuración de tests unitarios y de render UI
├── package.json                # Dependencias y scripts de ejecución
├── tsconfig.json               # Configuración estricta de TypeScript
├── assets/                     # Recursos gráficos (iconos, splash, imágenes)
├── supabase/                   # Migraciones SQL, schema.sql generado y Edge Functions
└── src/
    ├── di/                     # Contenedor de inyección de dependencias (container.ts)
    ├── domain/                 # Lógica de negocio pura (independiente de UI y frameworks)
    │   ├── models/             # Entidades (Caso, Animal, Turno, Rescate, Ajustes, etc.)
    │   ├── repositories/       # Contratos / puertos de repositorios
    │   ├── services/           # Servicios de dominio (AgruparCamadas, FiltrarCasos, RecordatorioTurnos)
    │   └── usecases/           # Casos de uso (RegistrarRescate, CalcularPrioridadCasoUseCase, etc.)
    ├── data/                   # Acceso y persistencia de datos
    │   ├── local/              # SQLite (Database.ts), WebDatabase.ts, ModoDemo, CandadoApp, Notificaciones
    │   ├── mappers/            # Traductores DB Row <-> Modelo de Dominio
    │   ├── mock/               # Datos seed aislados exclusivamente para Modo Demo
    │   ├── remote/             # Supabase Auth, Storage, SyncEngine (Delta Merge) y servicios
    │   └── repositories/       # Implementaciones concretas (CasoRepositoryImpl, TurnoRepositoryImpl)
    └── presentation/           # Capa visual y de interacción
        ├── components/         # Componentes UI reutilizables (CasoCard, ResultadoFallback, BotonFavorito, etc.)
        ├── hooks/              # Custom Hooks (useCasos, useCaso, useCamadas, useTurnos, useAutoSync, etc.)
        ├── navigation/         # React Navigation (4 Bottom Tabs + Stack)
        ├── screens/            # Pantallas por módulo (auth, casos, camadas, detalle, rescate, estado, turnos, archivo, ajustes)
        ├── stores/             # Estado global reactivo con Zustand
        └── theme/              # Tokens de diseño (paleta de colores y tipografía)
```

---

## 🗄️ Estrategia Offline First y Persistencia

1. **Base de Datos SQLite Local (`expo-sqlite`):**
   - Base relacional local `perf.db` con `PRAGMA journal_mode = WAL;` y `PRAGMA foreign_keys = ON;` (con respaldo equivalente en `WebDatabase.ts` para web).
   - **Tablas Clave:**
     - `casos`: información individual del animal (`id` UUID v4, datos básicos, `especie`, `especie_detalle`, triaje multicriterio `gravedad_clinica` y `vulnerabilidad`, `nivel_prioridad`, `motivo_urgencia`, `puntaje_prioridad`, ubicación/coordenadas, tránsito, sanidad, `foto_local_uri`, `foto_remote_path`, `foto_sync_status`, `sync_status`, `creado_por_user_id`, `creado_por_nombre`, `modificado_por_user_id`, `updated_at`).
     - `animales`, `resultados_tests_animal`, `relaciones_animales`: fichas sanitarias individuales, resultados fijos por especie (`VIF/ViLeF`, `Parvo/Moquillo`, `Control clínico`) y vínculos familiares/de camada (`MAMA_DE`, `PAPA_DE`, `HIJO_DE`, `HIJA_DE`, `HERMANO_DE`, `HERMANA_DE`, `CAMADA_DE`).
     - `turnos` y `centros_veterinarios`: agenda médica con `notification_id` para cancelación reactiva y clínicas con `horarios` y `dias_atencion`.
     - `eventos_historial`: registro cronológico inmutable (*append-only*) de rescates, evoluciones y cambios de estado.
     - `operaciones_pendientes`: cola offline idempotente con `idempotency_key` y `changed_fields` para *Delta Merge*.
2. **Preferencias y Ajustes (`AsyncStorage`):**
   - `@perf_urgency_threshold_days`: umbral configurable de días sin revisión (default: 15 días).
   - `@perf_supabase_session`: persistencia offline de la sesión JWT.
   - `@perf_last_sync_timestamp`: marca temporal para hidratación incremental (*Pull Sync*).
   - `@perf_modo_demo` / `@perf_demo_sembrado`: aislamiento del Modo Demo frente al arranque real.
3. **Sincronización Automática (`useAutoSync` + `NetInfo`):**
   - Dispara sincronización automática al abrir la app, al volver a primer plano, al recuperar señal y tras guardar rescates/relaciones.

---

## ☁️ Backend Remoto: Supabase (Auth + RLS + Storage + Edge Functions)

El backend de **PERF Móvil** corre sobre **Supabase** (`kdnosvxrgoxsopmzkghh` por defecto en `src/data/remote/supabaseClient.ts`, configurable vía `.env`).

### 1. Seguridad y Control de Acceso (RLS + Sin `service_role` en la app)
- **Esquema único:** [`supabase/schema.sql`](supabase/schema.sql) se genera consolidando las 11 migraciones de [`supabase/migrations/`](supabase/migrations/) (`node supabase/generar-schema.js`) y se valida con `SchemaSupabase.test.ts`. Todas las migraciones (`20261030` a `20261130`) están aplicadas en el proyecto compartido.
- **Acceso Anónimo Cerrado + RLS:** el rol `anon` tiene revocado todo acceso a tablas; solo usuarios `authenticated` y aprobados operan sobre casos, fotos, relaciones y turnos.
- **Sin `service_role` en el cliente:** la app solo utiliza la clave pública (*publishable*). Las operaciones privilegiadas viven en el servidor:

| Responsabilidad | Implementación en servidor |
|---|---|
| Registro con recursos y zonas | Trigger `crear_perfil_al_registrarse` |
| Listar postulantes pendientes | Consulta RLS restringida al único administrador |
| Aprobar / rechazar en Ajustes | Funciones SQL `aprobar_voluntario` / `rechazar_voluntario` |
| Aviso por correo a coordinadores | Edge Function `notificar-voluntario` (secret `RESEND_API_KEY`) |
| Aprobación/rechazo por enlace | Edge Function `gestionar-voluntario` con token de un solo uso |

### 2. Almacenamiento Privado de Fotografías (`casos-fotos`)
- Bucket privado (`public = false`) con acceso mediante URLs firmadas (`createSignedUrl`).
- Subida en 2 fases en `SincronizacionFotos.ts` con `upsert: false` (tolerante a reintentos sin sobrescribir archivos existentes).

---

## 🔄 Motor de Sincronización Bidireccional (`SyncEngine`)

1. **Idempotencia y UUID v4:** todas las entidades generan su UUID en el cliente y se envían con `UPSERT` idempotente.
2. **Fusión Parcial (*Delta Merge*):** `aplicar_cambios_caso()` fusiona propiedad por propiedad según `changed_fields` y `updated_at` sin pisar cambios concurrentes de otros voluntarios (registrando descartes en `conflictos`).
3. **Colecciones *Append-Only*:** `eventos_historial` y `turnos` coexisten cronológicamente sin sobrescribirse.
4. **Regla de Cierre Definitivo:** un caso en estado `ADOPTADO` o `FALLECIDO` queda sellado frente a ediciones clínicas/tránsito atrasadas y cancela sus recordatorios pendientes.
5. **Pull Sync Incremental:** `pullRemoteChanges(last_synced_at)` descarga novedades (casos, relaciones, tests, animales, historial, clínicas y turnos) e hidrata SQLite local.

---

## 🎯 Criterio de Urgencia Multicriterio (`CalcularPrioridadCasoUseCase`)

| Nivel de Prioridad | Criterios Determinísticos de Asignación | Puntaje Base |
|---|---|---|
| **URGENTE (Prioridad 1)** | `gravedad_clinica === 'CRITICA'` **O** `vulnerabilidad === 'LACTANTE_SIN_MADRE'` **O** `vulnerabilidad === 'SIN_TRANSITO'` **O** tests virales/caninos positivos **O** días **sin revisión** $>$ umbral configurable (15 días). | 700 - 1000 |
| **ATENCION (Prioridad 2)** | `gravedad_clinica === 'MODERADA'` **O** `vulnerabilidad === 'EN_TRATAMIENTO'` **O** días sin revisión $\ge 70\%$ del umbral (11 días con umbral 15). | 400 - 600 |
| **AL_DIA (Prioridad 3)** | Casos activos estables que no cumplen condiciones de urgencia ni atención. | 100 - 300 |
| **Casos Cerrados** | Casos en estado `ADOPTADO` o `FALLECIDO` **nunca** se computan como urgentes. | 0 |

- **Días sin revisión:** se calculan desde la última revisión clínica real del historial (visita veterinaria, nota, tratamiento, desparasitación, vacunación o cirugía; cambios de tránsito o adopciones no cuentan).
- **Cálculo dinámico al mostrar:** tarjetas, detalle y filtros calculan prioridad en vivo con el umbral configurado en Ajustes (`prioridadDeCaso`).

---

## ✅ Estado del Proyecto y Pendientes Finales

### Implementado
- [x] **Alta de rescate individual o en camada/familia** conservando `PasoFoto` (3 pasos), `ElegirCantidad`, `FichasHermanos` + `FotoAnimal` con informes individuales independientes, definición de 4 roles distintos (**`Cría`**, **`Hermano/a`**, **`Mamá`**, **`Papá`**) al final del registro y confirmación antes de descartar (`usePreventRemove` + `borradorTieneDatos`).
- [x] **Pestaña `Camadas` y vista `DetalleCamada`:** agrupa camadas y vínculos familiares (madre, padre, hermanos), excluye animales únicos independientes, conserva la historia completa incluyendo `ADOPTADO` y `FALLECIDO`, muestra informes individuales y exporta el parte por `Share`.
- [x] **Pantallas de resultado resilientes (`ResultadoFallback`):** elimina pantallas en blanco ante carga lenta o falta de datos en cambios de estado, guardado de rescates y turnos (`useCaso`, `useTurnoCompleto` con soporte a casos archivados, estados vacíos/error en `AgendarTurnoScreen`).
- [x] **Seguimiento individual y parentesco (`relaciones_animales`):** ficha independiente por animal, `AgregarHermanos`, `AgregarACamada` y navegación directa entre familiares y hacia su camada completa.
- [x] **Seguridad y roles:** Auth JWT persistente offline, RLS, acceso anónimo cerrado, administrador único, aprobación por correo/panel y candado biométrico/PIN (`CandadoApp`).
- [x] **Multi-especie y sanidad fija:** `Gato`, `Perro`, `Otro` (sugerencias en múltiples filas), tests fijos por especie, desparasitación con fechas exactas y botones de WhatsApp en contactos y clínicas.
- [x] **Directorio veterinario y turnos:** altas/edición por administrador con días de atención (`lun..dom`) y horarios, prevención de superposición, recordatorios configurables (30 min a 2 días) y canal Android sin error de sonido.
- [x] **Datos Seed renovados para Modo Demo:** 20 casos nuevos (3 camadas con nombre + 1 familia por vínculo directo + 6 animales únicos independientes), 5 turnos y 3 clínicas, con purga automática de seeds anteriores.

### Pendientes operativos previos a entrega final / producción
- [ ] Cargar los secrets `RESEND_API_KEY` y `APP_URL` en Supabase para habilitar el envío real de correos desde `notificar-voluntario` y rotar `service_role` si corresponde.
- [ ] Vincular `perfil_id` de las cuentas reales en la tabla `coordinadores` y cargar las veterinarias reales del refugio.
- [ ] Validar con el refugio los pesos y umbrales de prioridad (11 / 15 días) y limpiar datos/cuentas de prueba en Supabase antes de pasar a producción.
- [ ] Regenerar `android/` (`npx expo prebuild`) si cambian permisos/nombre nativo y compilar el APK de entrega tras probar en dos celulares físicos.

---

## 📱 Módulos y Pantallas

### 1. Autenticación (`presentation/screens/auth/`)
- **`LoginScreen`**: inicio de sesión con correo/contraseña, vista compacta que oculta el banner cuando se abre el teclado, ingreso biométrico de sesión recordada, acceso al **Modo Demo** (*"Probar sin cuenta"*) y enlace a recuperación de clave.
- **`RegistroScreen`**: alta de voluntarios con zonas múltiples (`SelectorZonas`) y recursos; queda pendiente hasta aprobación del administrador.
- **`RecuperarClaveScreen` / `CambiarClaveScreen` / `PantallaCandado`**: recuperación, cambio de contraseña y bloqueo opcional con huella/PIN.

### 2. Gestión de Casos (`presentation/screens/casos/` & `detalle/`)
- **`CasosScreen`**: bandeja principal con buscador (nombre, zona o vínculo), selector **Todos / Mis casos**, filtros de urgencia (**Urgentes**, **Atención**, **Al día**) y tarjetas `CasoCard` (muestran camada/vínculo principal y autor del rescate).
- **`DetalleCasoScreen`**: fotografía ampliada, reseña sanitaria por especie, tarjeta **Parentesco y Camada** (con acceso directo a `DetalleCamadaScreen` y `AgregarACamada`), geolocalización, contacto por llamada o WhatsApp, historial de eventos y accesos a turno/cambio de estado.
- **`EditarCasoScreen` / `EditarSanidadScreen` / `NuevaNotaHistorialScreen`**: edición con guardado explícito (botón **Guardar**) y deselección al volver a tocar chips opcionales.

### 3. Pestaña Camadas (`presentation/screens/camadas/`)
- **`CamadasScreen`**: cuarta pestaña principal enfocada en camadas y grupos familiares (`Todas`, `Con activos`, `Históricas`), buscador por camada/animal/barrio, conteo de activos/adoptados/fallecidos y prioridad máxima del grupo. Excluye registros de animales únicos sin vínculos.
- **`DetalleCamadaScreen`**: resumen histórico del grupo, listado de **informes individuales** de cada integrante (activos, adoptados y fallecidos) con rol (`Cría`, `Hermano/a`, `Mamá`, `Papá`), botón directo para ver ficha o cambiar estado de un solo animal, suma de nuevos integrantes y exportación de informe completo (`Share`).

### 4. Flujo "Nuevo Rescate" (`presentation/screens/rescate/`)
- **Inicio (`ElegirCantidad`)**: pregunta *"¿Cuántos animales rescataste?"* (un solo animal o camada/familia).
- **Paso 1 (`PasoFoto`)**: cámara en vivo con grilla, flash, cámara frontal/trasera, galería y *"Omitir foto por urgencia"*.
- **Paso 2 (`PasoDatos`)**: datos del Animal 1, triaje multicriterio, GPS con geocodificación inversa, ficha sanitaria; en rescate múltiple suma nombre de camada/grupo, `FichasHermanos` (foto e informe independiente por animal) y la sección final **"Relación de cada animal en la camada"** (`Cría`, `Hermano/a`, `Mamá`, `Papá`).
- **Paso 3 (`PasoConfirmar`)**: resumen completo del rescate (y tabla de integrantes con su rol confirmado e informe individual) antes de guardar.
- **Protección de salida (`usePreventRemove`) y resultados:** el botón Atrás retrocede paso a paso y pide confirmación antes de descartar un borrador con datos; `RescateGuardadoScreen` y `ErrorGuardadoScreen` usan `ResultadoFallback`, ofrecen `AgregarHermanos` en camadas y permiten encadenar rescates emparentados.

### 5. Cambio de Estado (`presentation/screens/estado/`)
- **`CambioEstadoScreen` / `ConfirmacionCambioScreen`**: actualización individual de estado (`EN_TRANSITO`, `EN_CLINICA`, `PRE_ADOPTADO`, `EN_ADOPCION`, `ADOPTADO`, `FALLECIDO`) con recálculo de triaje, uso de `replace` para evitar duplicar eventos al volver atrás y `ResultadoFallback` si faltan datos.

### 6. Agenda Veterinaria y Directorio (`presentation/screens/turnos/`)
- **`TurnosScreen` / `AgendarTurnoScreen`**: agenda por clínica, validación de días de atención y horarios habilitados, manejo explícito de carga/error/sin casos activos o caso archivado, recordatorios configurables y `ResultadoFallback` en `TurnoAgendadoScreen` y `TurnoNoDisponibleScreen`.
- **`DirectorioClinicasScreen` / `EditarClinicaScreen`**: directorio con llamada/WhatsApp y alta/edición exclusiva para el administrador.

### 7. Ajustes, Perfiles y Archivo (`presentation/screens/ajustes/` & `archivo/`)
- **`AjustesScreen` / `ColaSincronizacionScreen`**: umbral de urgencia, recordatorio predeterminado, bloqueo biométrico/PIN, sincronización manual, cola pendiente y Panel de Coordinación (aprobación/rechazo de voluntarios).
- **`PerfilesScreen` / `PerfilDetalleScreen` / `PerfilVoluntarioScreen`**: perfil propio editable con foto/iniciales, zonas, recursos y cierre de sesión.
- **`ArchivoScreen`**: histórico de animales adoptados y fallecidos con fechas cortas (`dd/mm/aa`).

---

## 🧪 Datos Seed de Modo Demo (Botón "Probar sin cuenta")

Al entrar en **Modo Demo**, `CasoRepositoryImpl` y `TurnoRepositoryImpl` purgan automáticamente cualquier seed de versiones anteriores e insertan un conjunto actualizado para probar todas las funciones:

- **Camada `"Los del techo"` (5 gatos):** `Mora` (`Mamá`, en tránsito), `Lolo` (`Cría`, en clínica crítica), `Coco` (`Cría`, en tránsito moderada), `Nube` (`Cría`, en adopción sana) y `Bimba` (`Cría`, ya `ADOPTADO` en `Archivo`).
- **Camada `"Parque Centenario"` (4 perros):** `Pepe` (`Papá`, en tránsito), `Toby` (`Cría`, en adopción), `Chispita` (`Cría`, en tránsito) y `Rocco` (`Cría`, `FALLECIDO`).
- **Camada `"Hermanitos de Almagro"` (2 gatos):** `Milo` y `Nina` (`Hermano/a`, ambos `ADOPTADO` — visible en filtro `Históricas`).
- **Grupo `"Familia de Kira"` (3 perros, sin nombre de camada):** `Kira` (`Mamá`), `Pipo` (`Cría`, `PRE_ADOPTADO`) y `Lila` (`Cría`, en tránsito).
- **6 animales únicos independientes (excluidos de `Camadas`):** `Simón` (lactante sin madre), `Oreo` (`VIF_POSITIVO` en clínica), `Pelusa` (`SIN_TRANSITO`, urgente por días), `Copito` (`Otro` → `Conejo`), `Paco` (`Otro` → `Cobayo`) y `Barto` (`ADOPTADO`).
- **5 turnos próximos y 3 clínicas** con días de atención y horarios diferenciados.

> En inicio con cuenta real (`Supabase Auth`), los datos demo no se cargan y se purgan automáticamente si existían.

---

## 🔐 Roles, Perfiles y Evaluación del TP

- **Dos roles:** un único **Administrador** (`rol = 'coordinador'` en Supabase) y **Voluntarios**.
- **Para quienes evalúan el TP:**
  1. **Con la cuenta de evaluación** (voluntario aprobado `perf.voluntario.test@example.com`, cuya contraseña se entrega junto con el TP y no se publica en este repositorio): permite probar login real, sincronización bidireccional con Supabase, historial, turnos, camadas y clínicas.
  2. **Sin cuenta ("Probar sin cuenta"):** abre el **Modo Demo** con los 20 casos seed, camadas y turnos locales descritos arriba.
- **Si Supabase está pausado:** los proyectos gratuitos se pausan tras 7 días sin actividad; restaurar desde el panel (`Restore project` en `kdnosvxrgoxsopmzkghh`) sin pérdida de datos.

---

## 🛠️ Tecnologías y Librerías

| Tecnología / Paquete | Versión | Propósito en el Proyecto |
|---|---|---|
| **React** | `19.2.3` | Biblioteca base de interfaz de usuario. |
| **React Native** | `0.86.3` | Framework móvil multiplataforma. |
| **Expo** | `~57.0.27` | Suite de desarrollo y módulos nativos. |
| **TypeScript** | `~6.0.3` | Tipado estático estricto. |
| **React Navigation** | `^7.x` | Navegación Stack, Bottom Tabs y `usePreventRemove`. |
| **Zustand** | `^5.0.16` | Estado global reactivo. |
| **Supabase JS** | `^2.118.0` | Auth JWT, PostgreSQL con RLS y Storage privado. |
| **expo-sqlite** | `~57.0.4` | Persistencia relacional local con modo WAL. |
| **AsyncStorage** | `2.2.0` | Configuraciones, sesión offline y banderas de demo/sync. |
| **expo-camera** | `~57.0.6` | Cámara en vivo en `PasoFoto`. |
| **expo-image-picker** | `~57.0.20` | Cámara rápida y galería en fotos individuales/perfil. |
| **expo-location** | `~57.0.21` | GPS y geocodificación inversa. |
| **expo-notifications** | `~57.0.23` | Alarmas y recordatorios locales en Android. |
| **expo-local-authentication** | `~57.0.3` | Candado biométrico o PIN al abrir la app. |
| **NetInfo** | `12.0.1` | Detección de conectividad y disparo de `useAutoSync`. |
| **Jest / ts-jest** | `30.x / 29.x` | Suite de pruebas unitarias y de renderizado UI. |

---

## 📦 Instalación, Verificación y APK

### 1. Instalación local
```bash
git clone https://github.com/Fashisus07/PERF-App.git
cd PERF-App
npm install
cp .env.example .env
```
Completar `.env` con `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY` (el proyecto ya trae valores por defecto del entorno compartido en `supabaseClient.ts`).

### 2. Iniciar la app
```bash
npm start            # Inicia Metro (a = Android, w = Web, QR = Expo Go)
npx expo start --tunnel
npm run android      # Build nativo local con Android SDK
```

### 3. Verificación técnica y tests
```bash
npx tsc --noEmit     # Verificación estricta de TypeScript
npm test             # Suite Jest (dominio, camadas, seeds, sync, UI y schema)
```
Suites principales incluidas:
- `Hermanos.test.ts` y `AgruparCamadas.test.ts`: roles separados (`Cría`, `Hermano/a`, `Mamá`, `Papá`), `borradorTieneDatos`, exclusión de animales únicos, historial de adoptados/fallecidos e informe de camada.
- `CasosMock.test.ts`: integridad de los 20 casos seed, UUID v4, relaciones y turnos.
- `CalcularPrioridadCasoUseCase.test.ts` / `PrioridadDeCaso.test.ts`: algoritmo multicriterio multi-especie.
- `AgendarTurno.test.ts` / `DeltaMerge.test.ts` / `ColaOffline.test.ts` / `MigracionPrioridades.test.ts`: agenda, sincronización y migraciones.
- `PantallasRender.test.ts` / `SchemaSupabase.test.ts`: renderizado UI y coherencia de `migrations/ -> schema.sql`.

### 4. Cómo generar el APK de entrega
Requiere JDK 17 y Android SDK (sin cuenta de EAS):
```powershell
$env:JAVA_HOME="C:\Program Files\Java\jdk-17"; $env:PATH="$env:JAVA_HOME\bin;$env:PATH"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_TOOL_OPTIONS="--enable-native-access=ALL-UNNAMED"
cd android; .\gradlew.bat assembleRelease
```
El APK se genera en `android/app/build/outputs/apk/release/app-release.apk` (para reducir tamaño solo a celulares modernos agregar `-PreactNativeArchitectures=arm64-v8a`).

---

## 🧪 Pruebas de Capacidades Nativas en Emulador

- **Cámara:** el emulador Android usa cámara virtual animada; en dispositivo físico captura fotos reales.
- **Geolocalización (GPS):**
  ```bash
  adb emu geo fix -58.4106 -34.6094
  ```
- **Alarmas programadas en Android:**
  ```bash
  adb shell dumpsys alarm | grep org.perf.movil
  ```
- **Modo Sin Conexión (Offline):** activar Modo Avión para probar alta de rescates/camadas, cambios de estado y turnos en SQLite local con sincronización automática al reconectar.

---

## 📄 Scripts Disponibles en `package.json`

| Comando | Descripción |
|---|---|
| `npm start` | Inicia el servidor de desarrollo de Metro con Expo. |
| `npm test` | Ejecuta la suite de pruebas unitarias y de renderizado UI con Jest. |
| `npm run android` | Compila y ejecuta el proyecto nativo en Android. |
| `npm run ios` | Compila y ejecuta el proyecto nativo en iOS (requiere macOS). |
| `npm run web` | Inicia la previsualización web en el navegador. |
| `npx tsc --noEmit` | Comprueba tipos de TypeScript de forma estricta. |

---

## 👥 Equipo de Desarrollo

Proyecto desarrollado en el marco del **Trabajo Práctico Obligatorio (TPO)** de **Desarrollo de Aplicaciones I** - UADE.

- **Mateo Mirarchi**
- **Facundo Pérez Espinosa**
- **Tobías Reodriguez**
