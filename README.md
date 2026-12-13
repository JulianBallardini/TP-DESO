# TP-DESO — Sistema de Evaluación de Candidatos (Grupo 30)

Aplicación full-stack para la gestión y evaluación de candidatos en procesos de selección para puestos de trabajo, desarrollada para **Desarrollo de Software (DESO 2026)** como extensión de la implementación realizada en **Diseño de Sistemas de Información (DDS 2026)** de la UTN.

- **Enunciado DESO 2026:** [`docs/DESO - Enunciado TP 2026.pdf`](docs/DESO%20-%20Enunciado%20TP%202026.pdf)
- **Documentación y diagramas DDS:** [`docs/README.md`](docs/README.md)
- **Guía paso a paso de ejecución:** [`GUIA_EJECUCION.md`](GUIA_EJECUCION.md)

## Estado general del proyecto

- **Base de datos:** PostgreSQL 17 mediante Docker ([`database/docker-compose.yml`](database/docker-compose.yml)), con esquema creado por [`backend/src/main/resources/schema.sql`](backend/src/main/resources/schema.sql) (Hibernate solo lo valida con `ddl-auto=validate`) y datos iniciales en [`backend/src/main/resources/data.sql`](backend/src/main/resources/data.sql).
- **Backend:** API REST en Spring Boot 4.1.3 (Java 21), Spring Data JPA, Spring Security (JWT stateless), Validation, OpenAPI/Swagger, Apache POI, PostgreSQL Driver y Lombok, en el paquete `com.g14.capitalhumano`.
- **Frontend:** Aplicación web en Next.js 15 (`15.5.29`), React 19 (`19.1.0`), TypeScript 5 y Tailwind CSS 4 en [`frontend/`](frontend/).
- **Pruebas:** Suite de 29 clases de prueba en `backend/src/test/` (243 pruebas en total: 194 unitarias/HTTP sin BD y 49 de repositorios e integración con PostgreSQL) detalladas en [`docs/pruebas-backend-por-capa.md`](docs/pruebas-backend-por-capa.md).
- **Documentación:** Diagramas (DER, clases, secuencia), enunciados y devoluciones en [`docs/README.md`](docs/README.md).

## Estado de implementación — Casos de Uso (DESO 2026)

| CU | Caso de uso | Backend | Frontend | Estado / Notas |
| --- | --- | --- | --- | --- |
| **CU 01** | Autenticar usuario | ✅ (`AuthController`, `GestorAutenticacionImpl`, JWT + LDAP simulado) | ✅ (`/login`, requerido) | Completo |
| **CU 06** | Importar candidatos | ✅ (`CandidatoController`, `GestorCandidatos`, `CandidatoCSVAdapter`) | ✅ (`/consultores/candidatos/importar`, requerido) | Completo |
| **CU 09** | Dar de alta puesto | ✅ (`PuestoController`, `GestorPuestos.altaPuesto`, `POST /api/puestos`) | ✅ (`/consultores/puestos`, `/consultores/puestos/nuevo`, requerido) | Completo |
| **CU 13** | Dar de alta competencia | ✅ (`CompetenciaController`, `GestorCompetencias`, `POST /api/competencias`) | ✅ (`/consultores/competencias`, `/consultores/competencias/nueva`) | Completo |
| **CU 17** | Dar de alta factor | ✅ (`CompetenciaController`, `GestorFactores.altaFactor`, `POST /api/factores`) | ➖ (no exigido en mínimo Front) | Completo (Back; Front opcional) |
| **CU 20** | Gestionar preguntas | ✅ (`GET /api/preguntas`, filtros combinados) | ✅ (`/consultores/preguntas`, requerido) | Completo |
| **CU 21** | Dar de alta pregunta | ✅ (`POST /api/preguntas`, cascada competencia/factor y ponderaciones que suman 10) | ✅ (`/consultores/preguntas/nueva`, requerido) | Completo |
| **CU 22** | Modificar pregunta | ✅ (`PUT /api/preguntas/{id}`) | ✅ (`ModalEditarPregunta`, requerido) | Completo |
| **CU 23** | Dar de baja pregunta | ✅ (`DELETE /api/preguntas/{id}`, baja lógica con auditoría) | ✅ (`/consultores/preguntas`, requerido) | Completo |
| **CU 24** | Gestionar opciones de respuesta | ✅ (`GET`, `PUT`, `DELETE /api/opciones-respuesta`, `GestorOpcionesRespuesta`) | ✅ (`/consultores/opciones-respuesta`, `ModalEditarOpcionRespuesta`, requerido) | Completo |
| **CU 29** | Dar de alta opción de respuesta | ✅ (`POST /api/opciones-respuesta`, `GestorOpcionesRespuesta.altaOpcion`) | ✅ (`/consultores/opciones-respuesta/nueva`, requerido) | Completo |
| **CU 25** | Evaluar candidatos | ✅ (`EvaluacionController`, vista previa, confirmación, claves y exportación Excel) | ✅ (`/consultores/evaluar-candidatos`, requerido) | Completo |
| **CU 26** | Completar cuestionario | ✅ (`CuestionarioController`, bloques, tiempo máximo y control de accesos) | ✅ (`/cuestionario`, requerido) | Completo |
| **CU 28** | Emitir orden de mérito | ✅ (`ReporteController`, `GestorPuestos.buscarPuestos`, `GestorReportes`) | ✅ (`/consultores/orden-merito`, con impresión, requerido) | Completo |
| **CU 33** | Generar pregunta con IA *(opcional)* | ✅ (`POST /api/preguntas/generar-ia`, `GestorPreguntas.generarPreguntaConIA`, `GeminiClienteIA` / `MockClienteIA`) | ✅ (`ModalGenerarPreguntaIA` en `/consultores/preguntas/nueva`) | Completo (opcional) |

> **Nota sobre CUs de soporte ya implementados:** búsqueda de puestos (**CU 08**, `GET /api/puestos` y `GET /api/reportes/puestos`) y modificación/baja de opciones de respuesta (**CU 30/31**, `PUT` y `DELETE /api/opciones-respuesta/{id}`).

## Implementado vs. Pendiente (Requisitos del TP DESO)

### Ya implementado (requisitos mínimos y opcionales)

- [x] Arquitectura en capas con separación entre controladores REST (`controller/`), lógica de negocio (`service/`) y acceso a datos mediante patrón DAO (`dao/` + `repository/`).
- [x] Base de datos relacional PostgreSQL 17 con Docker Compose, esquema DDL ([`backend/src/main/resources/schema.sql`](backend/src/main/resources/schema.sql), validado por Hibernate con `ddl-auto=validate`) y datos iniciales ampliados para probar todos los CUs ([`backend/src/main/resources/data.sql`](backend/src/main/resources/data.sql)).
- [x] Autenticación con JWT stateless para consultores y candidatos (CU 01).
- [x] Flujo completo (Back + Front) de todos los CUs requeridos: **CU 01, CU 06, CU 09, CU 13, CU 20, CU 21, CU 22, CU 23, CU 24, CU 29, CU 25, CU 26 y CU 28**, más soporte de **CU 08** y **CU 30/31**.
- [x] Backend completo de **CU 17 (Dar de alta factor)** (`POST /api/factores`, `GestorFactores.altaFactor`, pruebas unitarias y de controlador).
- [x] **Cuatro patrones de diseño:** 4 de 4 implementados (Facade, Builder, Adapter y State). Ver [Patrones de diseño](#patrones-de-diseño).
- [x] Documentación OpenAPI / Swagger UI en el backend y endpoints de ejemplo en este README.
- [x] Suite de 29 clases de prueba en `backend/src/test/` (incluye tests unitarios de CU 06, CU 09, CU 13 y CU 17) con JaCoCo configurado en `backend/pom.xml` (≥ 80% de cobertura en la capa `service/`).
- [x] Diagramas de clases, secuencia y DER en [`docs/`](docs/README.md).
- [x] *(Opcional)* **CU 33 (Generar pregunta con IA):** implementado con modo mock local activado por defecto (`app.ia.mock=true`) y soporte para Google Gemini API configurando `.env` con `GEMINI_API_KEY` y `APP_IA_MOCK=false` (modelo por defecto `gemini-3.5-flash-lite`).

### Mejoras opcionales de entrega

- [ ] *(Opcional)* Revisión final de Javadoc en clases/métodos y prácticas valoradas (principios SOLID, `Optional`/Generics/interfaces funcionales/`java.time`, Gitflow o Feature Branch con Conventional Commits).

## Patrones de diseño

Además del patrón **DAO** (requisito 5: interfaces en `dao/`, implementaciones en `repository/`), el sistema aplica los siguientes patrones:

| Patrón | Tipo | Dónde | Estado |
| --- | --- | --- | --- |
| Facade | Estructural | `GestorEvaluaciones` | ✅ |
| Builder | Creacional | `Cuestionario.Builder` | ✅ |
| Adapter | Estructural | `CandidatoCSVAdapter` (CU06) | ✅ |
| State | Comportamiento | `EstadoCuestionarioState` y una clase por estado | ✅ |

### Facade — `GestorEvaluaciones`

- **Problema:** confirmar una evaluación (CU25) implica obtener el consultor, validar la vista previa, crear la evaluación, crear un cuestionario por candidato, sortear las preguntas y guardar todo en una transacción. Si el controller hiciera todo eso, quedaría acoplado a siete DAO y a otro gestor.
- **Solución:** [`GestorEvaluaciones`](backend/src/main/java/com/g14/capitalhumano/service/GestorEvaluaciones.java) ofrece una interfaz simple (`prepararEvaluacion`, `confirmarEvaluacion`, etc.) y esconde el subsistema: `ICandidatoDAO`, `IPuestoDAO`, `IEvaluacionDAO`, `ICuestionarioDAO`, `IUsuarioDAO`, `IFactorDAO`, `IPreguntaDAO` y `GestorCuestionario`.
- **Cliente:** [`EvaluacionController`](backend/src/main/java/com/g14/capitalhumano/controller/EvaluacionController.java), que solo conoce a la fachada y resuelve cada endpoint con una sola llamada.

### Builder — `Cuestionario.Builder`

- **Problema:** `Cuestionario` tiene muchos atributos y al crearlo (CU25) solo se cargan algunos.
- **Solución:** [`Cuestionario`](backend/src/main/java/com/g14/capitalhumano/entity/Cuestionario.java) tiene una clase anidada `Builder` que carga los datos paso a paso: `Cuestionario.builder().clave(...).estado(...).candidato(...).build()`.
- **Cliente:** `GestorEvaluaciones.crearCuestionario`.

### Adapter — `CandidatoCSVAdapter`

- **Problema:** el formato CSV externo de candidatos (separado por `;`, encabezados propios y validaciones de archivo) no coincide con el modelo de dominio `Candidato` que espera `GestorCandidatos` (CU06).
- **Solución:** [`ICandidatoImportador`](backend/src/main/java/com/g14/capitalhumano/service/importacion/ICandidatoImportador.java) define el puerto `importar(InputStream)` y [`CandidatoCSVAdapter`](backend/src/main/java/com/g14/capitalhumano/service/importacion/CandidatoCSVAdapter.java) adapta y valida el CSV al dominio.
- **Cliente:** [`GestorCandidatos`](backend/src/main/java/com/g14/capitalhumano/service/GestorCandidatos.java).

### State — `EstadoCuestionarioState`

- **Problema:** al iniciar un cuestionario (CU26) lo que pasa depende de su estado, y eso estaba en un `switch` dentro de `GestorCuestionario`.
- **Solución:** en [`service/estado/`](backend/src/main/java/com/g14/capitalhumano/service/estado/) hay una interfaz `EstadoCuestionarioState` y una clase por estado (`ActivoState`, `EnProcesoState`, `CompletoState`, `IncompletoState`, `SinContestarState`). `GestorCuestionario.iniciarCuestionario` elige la clase según el estado guardado y le delega.
- **Contexto:** `GestorCuestionario`.

## Stack tecnológico

| Componente | Versión / Tecnología |
| --- | --- |
| Java | 21 ([`backend/pom.xml`](backend/pom.xml)) |
| Spring Boot | 4.1.3 |
| Maven Wrapper | 3.10.1 ([`backend/.mvn/wrapper/maven-wrapper.properties`](backend/.mvn/wrapper/maven-wrapper.properties)) |
| Persistencia y seguridad | Spring Data JPA, Spring Security (JWT), Validation, PostgreSQL Driver |
| Documentación y exportación | Springdoc OpenAPI / Swagger UI (`2.8.5`), Apache POI (`6.0.0`) |
| Testing | JUnit 5, Mockito, Spring Boot Test (`spring-boot-starter-*-test`) |
| Frontend | Next.js `15.5.29`, React `19.1.0`, TypeScript 5, Tailwind CSS 4 |
| Base de datos | PostgreSQL 17 (puerto `5433`) y pgAdmin 4 (puerto `5050`) |

## Estructura del repositorio

```text
TP-DESO/
├── backend/
│   ├── src/main/java/com/g14/capitalhumano/
│   │   ├── autenticacion/   # JWT, SecurityConfig, AuthController, LDAP simulado
│   │   ├── config/          # OpenAPI / Swagger
│   │   ├── controller/      # Candidato, Puesto, Competencia, Pregunta, OpcionRespuesta, Evaluacion, Cuestionario, Reporte
│   │   ├── dao/             # Interfaces DAO
│   │   ├── dto/             # DTOs de entrada/salida
│   │   ├── entity/          # Entidades JPA
│   │   ├── exception/       # GlobalExceptionHandler y excepciones de negocio
│   │   ├── repository/      # Implementaciones JPA de los DAO
│   │   └── service/         # Gestores de negocio
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   ├── schema.sql       # Creación de tablas (DDL)
│   │   └── data.sql         # Datos iniciales de prueba
│   └── src/test/java/       # Pruebas unitarias, HTTP, repositorios e integración
├── frontend/
│   └── src/
│       ├── app/             # Rutas App Router (login, menú, consultores, cuestionario)
│       ├── components/      # Componentes UI reutilizables (popups)
│       ├── constants/       # Límites y constantes de validación
│       ├── features/        # Componentes específicos de dominio
│       ├── lib/             # apiClient (fetch + JWT) y manejo de sesión
│       ├── services/        # Servicios HTTP hacia la API REST
│       └── types/           # Tipos TypeScript alineados con los DTOs
├── database/
│   └── docker-compose.yml   # Servicios postgres y pgadmin (los scripts SQL oficiales están en backend/src/main/resources/)
├── docs/                    # Enunciados, DER, diagramas de clases, secuencia, entregas y pruebas
├── .env.example             # Plantilla de variables de entorno para IA (CU 33)
├── GUIA_EJECUCION.md
└── README.md
```

## Cómo ejecutar el proyecto localmente

### Requisitos previos

- **Docker** y **Docker Compose** (para PostgreSQL y pgAdmin)
- **Java 21** (para el backend Spring Boot)
- **Node.js** y **npm** (para el frontend Next.js)

### 1. Base de datos (PostgreSQL)

```bash
cd database
docker compose up -d postgres
```

*(Opcional: `docker compose up -d` para levantar también **pgAdmin 4** en `http://localhost:5050`.)*

- **PostgreSQL 17:** `localhost:5433` — base `capital_humano`, usuario/contraseña `postgres` / `postgres`.
- **pgAdmin 4 (opcional):** `http://localhost:5050` — email/contraseña `admin@tp.com` / `admin`.

> **Nota:** Con la configuración actual (`spring.docker.compose.enabled=true`, `spring.jpa.hibernate.ddl-auto=validate` y `spring.sql.init.mode=always`), al iniciar el backend se levanta automáticamente el contenedor `postgres` (con Docker en ejecución), se recrean las tablas con `schema.sql`, se cargan los datos de `data.sql` y Hibernate valida que las entidades coincidan con las tablas.

#### Ejecutar scripts de esquema y seed manualmente

Si querés correr la creación de tablas ([`schema.sql`](backend/src/main/resources/schema.sql)) y el seed inicial ([`data.sql`](backend/src/main/resources/data.sql)) manualmente contra el contenedor `tp-postgres` ya levantado:

- **Linux / macOS:**

```bash
docker exec -i tp-postgres psql -U postgres -d capital_humano < backend/src/main/resources/schema.sql
docker exec -i tp-postgres psql -U postgres -d capital_humano < backend/src/main/resources/data.sql
```

- **Windows (PowerShell):**

```powershell
Get-Content -Raw backend/src/main/resources/schema.sql | docker exec -i tp-postgres psql -U postgres -d capital_humano
Get-Content -Raw backend/src/main/resources/data.sql | docker exec -i tp-postgres psql -U postgres -d capital_humano
```

### 2. Backend (Spring Boot)

#### Configuración de IA — CU 33 (modo mock por defecto)

Por defecto, el backend arranca con el **modo mock activado** (`app.ia.mock=${APP_IA_MOCK:true}` en [`application.properties`](backend/src/main/resources/application.properties)), por lo que **CU 33 (Generar pregunta con IA)** funciona sin necesidad de crear `.env` ni contar con una API key.

Si querés **desactivar el mock** y usar la API real de Google Gemini:

1. Copiá [`.env.example`](.env.example) a `.env` en la raíz del proyecto:
   - Linux / macOS:
     ```bash
     cp .env.example .env
     ```
   - Windows (PowerShell):
     ```powershell
     Copy-Item .env.example .env
     ```
2. Editá `.env`, completá `GEMINI_API_KEY` con tu clave de Google AI Studio y asegurá `APP_IA_MOCK=false`:
   ```env
   GEMINI_API_KEY=tu_api_key_de_ai_studio
   GEMINI_MODEL=gemini-3.5-flash-lite
   APP_IA_MOCK=false
   ```
3. Reiniciá el backend (Spring Boot carga `.env` automáticamente vía `spring.config.import`).

Para volver a activar el modo mock, definí `APP_IA_MOCK=true` en `.env` (o eliminá el archivo `.env`).

En Linux / macOS:

```bash
cd backend
./mvnw spring-boot:run
```

En Linux, si `JAVA_HOME` apunta a otra versión, especificar Java 21:

```bash
JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64 ./mvnw spring-boot:run
```

En Windows (PowerShell / CMD):

```cmd
cd backend
mvnw.cmd spring-boot:run
```

El backend queda disponible en `http://localhost:8080/api` y la documentación interactiva en Swagger UI: `http://localhost:8080/swagger-ui.html`.

### 3. Frontend (Next.js)

```bash
cd frontend
npm install
npm run dev
```

El frontend queda disponible en `http://localhost:3000`.

### Credenciales y datos de prueba (`data.sql`)

Al iniciar el backend con `spring.sql.init.mode=always`, [`backend/src/main/resources/data.sql`](backend/src/main/resources/data.sql) carga datos de prueba para cubrir tanto los **caminos asertivos** como los **caminos alternativos y de error** de cada caso de uso.

#### Usuarios Consultores (**CU 01**)

En modo desarrollo (`app.ldap.enabled=false`), todos los consultores activos usan la contraseña **`admin123`**.

| Usuario | Contraseña | Estado | Para qué sirve / Escenario que prueba |
| --- | --- | --- | --- |
| `ADMIN` | `admin123` | Activo | Consultor principal; login válido (**CU 01**) y creador de evaluaciones de prueba en `P001` y `P003`. |
| `JUAN` | `admin123` | Activo | Segundo consultor activo; login válido (**CU 01**) y creador de `EVALUACION ARQUITECTO 2026`. |
| `MARIA` | `admin123` | Activo | Tercer consultor activo; login válido (**CU 01**) y creadora de `EVALUACION ANALISTA 2026 - TANDA 2`. |
| `INACTIVO` | `admin123` | Inactivo (`activo=false`) | **Camino negativo CU 01:** usuario dado de baja; el login debe rechazarlo con `401` (*"El usuario o la contraseña no son válidos"*). |

#### Candidatos y Cuestionarios (**CU 01**, **CU 25**, **CU 26**, **CU 28**)

| N.º | Candidato | Documento | Clave | Estado cuestionario | Puesto / Evaluación | Para qué sirve / Escenario que prueba |
| --- | --- | --- | --- | --- | --- | --- |
| `1001` | `LOPEZ, ANDREA` | `DNI 30567890` | `CLAVE_CU028_1` | `COMPLETO` | `P001` (`EVALUACION ANALISTA 2026`) | **CU 28:** puesto `#1` en orden de mérito (puntaje 9.0, alcanza mínimos). **CU 25:** libre (ya finalizó). |
| `1002` | `SANCHEZ, DIEGO` | `DNI 33445566` | `CLAVE_CU028_2` | `COMPLETO` | `P001` (`EVALUACION ANALISTA 2026`) | **CU 28:** puesto `#2` en orden de mérito (puntaje 7.5, alcanza mínimos). |
| `1003` | `GOMEZ, LAURA` | `DNI 32123456` | `CLAVE_CU028_3` | `COMPLETO` | `P001` (`EVALUACION ANALISTA 2026`) | **CU 28:** completó pero no alcanza mínimo en `COMP002` (`5.0 < 6.0` -> sección *"No alcanzaron puntaje mínimo"*). |
| `1004` | `RODRIGUEZ, MARTIN` | `DNI 29667147` | `CLAVE_CU028_4` | `INCOMPLETO` | `P001` (`EVALUACION ANALISTA 2026`) | **CU 28:** sección *"Otros candidatos (Incompleto)"*, sin puntaje ni fecha fin. |
| `1005` | `FERNANDEZ, SOFIA` | `DNI 35111222` | — | Sin cuestionario | — | **Camino asertivo CU 25:** candidata libre para generar una nueva evaluación. |
| `1006` | `PEREZ, LUCAS` | `DNI 36222333` | — | Sin cuestionario | — | **Camino asertivo CU 25:** candidato libre para generar una nueva evaluación. |
| `1007` | `MARTINEZ, VALENTINA` | `DNI 37333444` | — | Sin cuestionario | — | **Camino asertivo CU 25:** candidata libre para generar una nueva evaluación. |
| `1008` | `GARCIA, MATEO` | `LE 18444555` | — | Sin cuestionario | — | **Camino asertivo CU 25:** candidato libre con tipo de documento `LE`. |
| `1009` | `DIAZ, CAMILA` | `PP 90555666` | — | Sin cuestionario | — | **Camino asertivo CU 25:** candidata libre con tipo de documento `PP` (Pasaporte). |
| `1010` | `TORRES, JULIAN` | `DNI 38101010` | `ACTIVO01` | `ACTIVO` | `P003` (`EVALUACION ARQUITECTO 2026`) | **Asertivo CU 01 + CU 26:** candidato listo para leer instrucciones y responder todo el cuestionario de `P003`. **Negativo CU 25:** bloqueado por cuestionario activo. |
| `1011` | `RUIZ, FLORENCIA` | `DNI 38111111` | `ACTIVO02` | `ACTIVO` | `P001` (`TANDA 2`) | **Asertivo CU 01 + CU 26:** lista para responder cuestionario en `P001`. **CU 28:** habilita 2.ª evaluación en `P001` para probar filtro múltiple. **Negativo CU 25:** bloqueada. |
| `1012` | `MORALES, NICOLAS` | `DNI 38121212` | `VENCID01` | `ACTIVO` (plazo vencido) | `P003` (`EVALUACION ARQUITECTO VENCIDA`, -20 días) | **Camino negativo CU 26:** excedió los `15` días para iniciar -> al presionar Aceptar pasa a `SIN_CONTESTAR` y cierra. **Negativo CU 25:** bloqueado. |
| `1013` | `CASTRO, MELINA` | `DNI 38131313` | `TIEMPO01` | `EN_PROCESO` (tiempo vencido) | `P003` (`EVALUACION ARQUITECTO 2026`) | **Camino negativo CU 26:** inició hace `90` min (límite `60` min) -> al retomar pasa a `INCOMPLETO` y cierra. **Negativo CU 25:** bloqueada. |
| `1014` | `SILVA, TOMAS` | `DNI 38141414` | `ACCESO01` | `EN_PROCESO` (accesos agotados) | `P003` (`EVALUACION ARQUITECTO 2026`) | **Camino negativo CU 26:** alcanzó `5/5` accesos -> al retomar marca `ACCESOS_SUPERADOS` / `INCOMPLETO` y cierra. **Negativo CU 25:** bloqueado. |
| `1015` | `ALVAREZ, PAULA` | `DNI 38151515` | `COMPLE01` | `COMPLETO` | `P003` (`EVALUACION ARQUITECTO 2026`) | **Camino negativo CU 26:** cuestionario ya completado. **CU 28:** puntaje `9.0` en `P003` (empate `#1`). |
| `1016` | `HERRERA, BRUNO` | `DNI 38161616` | `COMPLE02` | `COMPLETO` | `P003` (`EVALUACION ARQUITECTO 2026`) | **Camino negativo CU 26:** cuestionario ya completado. **CU 28:** puntaje `9.0` en `P003` (empate `#1` con `1015`). |
| `1017` | `MEDINA, CARLA` | `DNI 38171717` | `SINCON01` | `SIN_CONTESTAR` | `P003` (`EVALUACION ARQUITECTO 2026`) | **Camino negativo CU 26:** cuestionario vencido sin contestar. **CU 28:** sección *"Estado: Sin Contestar"* en `P003`. |
| `1018` | `SUAREZ, MARCOS` | `DNI 38181818` | — | `eliminado=true` | — | **Camino negativo CU 01 / CU 25:** candidato dado de baja lógica; no debe figurar en búsquedas ni poder ingresar. |

#### Empresas y Puestos (**CU 08**, **CU 25**, **CU 28**)

| Código | Puesto | Empresa | Estado | Competencias | Para qué sirve / Escenario que prueba |
| --- | --- | --- | --- | --- | --- |
| `P001` | `ANALISTA DE DATOS` | `GRINGOTTS` | Activo | `COMP001`, `COMP002` | **Asertivo CU 25 y CU 28:** 2 evaluaciones para probar checklist, ranking `#1`/`#2`, no alcanza mínimos e incompleto. |
| `P002` | `DESARROLLADOR BACKEND` | `WAYNE ENTERPRISES` | Activo | `COMP001`, `COMP003` | **Asertivo CU 25:** puesto evaluable limpio. **Negativo CU 28:** muestra advertencia *"El puesto DESARROLLADOR BACKEND no posee evaluaciones asociadas"*. |
| `P003` | `ARQUITECTO DE SOFTWARE` | `STARK INDUSTRIES` | Activo | `COMP001`, `COMP002`, `COMP003` | **Asertivo CU 25 y CU 28:** orden de mérito completo con empate `#1`/`#1` y estados `Incompleto` y `Sin Contestar`. |
| `P004` | `LIDER DE PROYECTO` | `WAYNE ENTERPRISES` | Activo | `COMP001`, `COMP004` | **Camino negativo CU 25:** no evaluable (`COMP004` tiene solo 1 pregunta en `FAC007`, requiere mínimo 2 por factor). |
| `P005` | `DIRECTOR DE INNOVACION` | `UMBRELLA CORP` | Activo | `COMP005` | **Camino negativo CU 25:** no evaluable (`COMP005` no tiene factores ni preguntas). |
| `P006` | `PUESTO CERRADO` | `UMBRELLA CORP` | Inactivo | — | **Camino negativo CU 08 / CU 28:** puesto inactivo; no debe aparecer al buscar puestos. |

#### Competencias (**CU 13**, **CU 20–23**, **CU 25**)

| Código | Nombre | Estado | Factores / Preguntas | Para qué sirve / Escenario que prueba |
| --- | --- | --- | --- | --- |
| `COMP001` | `GESTION DE PROYECTOS` | Activa | `FAC001` (2 preg.), `FAC002` (2 preg.) | Competencia técnica evaluable. |
| `COMP002` | `LEALTAD` | Activa | `FAC003` (2 preg.), `FAC004` (0 preg.) | Competencia actitudinal evaluable (tiene un factor con >= 2 preguntas). |
| `COMP003` | `TRABAJO EN EQUIPO` | Activa | `FAC005` (2 preg.), `FAC006` (2 preg.) | Competencia evaluable con escala `ESCALA_5` (`0, 1, 2, 3, 4`). |
| `COMP004` | `LIDERAZGO` | Activa | `FAC007` (1 preg.) | **Camino negativo CU 25:** no evaluable por tener menos de 2 preguntas en su único factor. |
| `COMP005` | `INNOVACION` | Activa | Sin factores ni preguntas | **Camino negativo CU 25:** no evaluable; útil para probar competencia sin uso. |
| `COMP006` | `COMPETENCIA HISTORICA` | Inactiva | — | **Camino negativo CU 13:** no se lista en `GET /api/competencias`, pero intentar crearla con código `COMP006` o nombre `COMPETENCIA HISTORICA` devuelve `409 Conflict`. |

## Cómo ejecutar las pruebas

Con la base de datos PostgreSQL levantada, ejecutar desde `backend/`:

- **Linux / macOS:**
  ```bash
  ./mvnw test
  ```
- **Windows (PowerShell / CMD):**
  ```cmd
  .\mvnw.cmd test
  ```
  Las pruebas del CU 06 que no usan base de datos se pueden correr solas, sin Docker:
    .\mvnw.cmd '-Dtest=CandidatoCSVAdapterTest,GestorCandidatosTest' test
Maven guarda los reportes por clase en `backend/target/surefire-reports`. El detalle de los casos por capa se encuentra en [`docs/pruebas-backend-por-capa.md`](docs/pruebas-backend-por-capa.md).

### Cobertura de tests

Al correr `./mvnw test` se genera el reporte de JaCoCo en `backend/target/site/jacoco/index.html`.

Cobertura de líneas solo con tests unitarios (Mockito), sin base de datos:

| Gestor | Cobertura |
| --- | --- |
| `GestorFactores` | 100% |
| `GestorPuestos` | 100% |
| `GestorCompetencias` | 97% |
| `GestorAutenticacionImpl` | 94% |
| `GestorEvaluaciones` | 93% |
| `GestorOpcionesRespuesta` | 92% |
| `GestorPreguntas` | 92% |
| `GestorReportes` | 89% |

## Endpoints REST por Caso de Uso

Base URL local: `http://localhost:8080` (documentación interactiva en `/swagger-ui.html`).
Todos los endpoints protegidos requieren el header `Authorization: Bearer <TOKEN>` obtenido en **CU 01**.

### CU 01 — Autenticar usuario
- `POST /api/auth/consultor` — Login de consultor (devuelve JWT).
- `POST /api/auth/candidato` — Login de candidato por documento y clave (devuelve JWT).
- `POST /api/auth/logout` — Cierre de sesión.
- `GET /api/auth/me` — Datos del usuario autenticado.

  Ejemplo de login de consultor:
  ```bash
  curl -X POST http://localhost:8080/api/auth/consultor \
    -H "Content-Type: application/json" \
    -d '{"usuario":"ADMIN","contrasena":"admin123"}'
  ```
  Con el `token` devuelto, enviarlo en los endpoints protegidos: `-H "Authorization: Bearer <TOKEN>"`.

  Ejemplo de login de candidato:
  ```bash
  curl -X POST http://localhost:8080/api/auth/candidato \
    -H "Content-Type: application/json" \
    -d '{"tipoDocumento":"DNI","nroDocumento":"38101010","clave":"ACTIVO01"}'
  ```

### CU 06 — Importar candidatos
- `POST /api/candidatos/importar` — Importa candidatos desde un CSV (**CU 06**). Requiere token de consultor. Cuerpo `multipart/form-data` con el campo `archivo` (extensión `.csv`, hasta 5 MB).
**Formato del CSV:** separador `;`, primera fila con los nombres de las columnas: `Nro candidato`, `Apellido`, `Nombre`, `Nro documento`, `Tipo documento` (DNI, LE, LC, PP), `Fecha de nacimiento` (aaaa-mm-dd), `Género` (H/M), `Nacionalidad`, `Email`, `Escolaridad`, `Eliminado` (True/False). Ejemplo: [`docs/ejemplos/candidatos-ejemplo.csv`](docs/ejemplos/candidatos-ejemplo.csv).
**Reglas** (la clave de cada fila es `Nro candidato`):
| Situación de la fila | Resultado |
| --- | --- |
| No existe en la base y `Eliminado=False` | Se crea |
| Existe y `Eliminado=False` | Se actualizan sus datos (si estaba dado de baja, se reactiva) |
| Existe y `Eliminado=True` | Baja lógica |
| No existe y `Eliminado=True`, o ya estaba dado de baja | Se ignora (no se cuenta) |
La operación es **todo o nada**: si el archivo tiene algún error, o un documento ya pertenece a otro candidato vigente, no se modifica nada y se informan todos los problemas juntos.
**Ejemplo (PowerShell):**
    $r = Invoke-RestMethod -Method Post -Uri http://localhost:8080/api/auth/consultor -ContentType 'application/json' -Body '{"usuario":"ADMIN","contrasena":"admin123"}'
    curl.exe -X POST http://localhost:8080/api/candidatos/importar -H "Authorization: Bearer $($r.token)" -F "archivo=@docs/ejemplos/candidatos-ejemplo.csv"
**Respuesta 200:** `{"cantidadCreados":3,"cantidadActualizados":2,"cantidadEliminados":1}`
**Respuesta 400** (archivo inválido): `{"status":400,"error":"Bad Request","mensaje":"El archivo CSV no es válido. Corrija los errores indicados y vuelva a importar.","errores":["Línea 2, columna Tipo documento: 'XX' no es válido; valores permitidos: DNI, LE, LC, PP."]}`. **413** si el archivo supera el tamaño máximo.

### CU 09 — Dar de alta puesto (y búsqueda CU 08)
- `GET /api/puestos?codigo=&nombre=&empresa=` — Buscar puestos activos (requiere al menos un criterio).
- `POST /api/puestos` — Dar de alta un puesto con sus competencias y ponderaciones mínimas (**CU 09**).
  Ejemplo de body:
  ```json
  {
    "codigo": "P010",
    "nombre": "INGENIERO DEVOPS",
    "descripcion": "AUTOMATIZACION CI/CD",
    "empresa": "WAYNE ENTERPRISES",
    "caracteristicas": [
      { "codigoCompetencia": "COMP001", "ponderacionMinima": 7.0 },
      { "codigoCompetencia": "COMP003", "ponderacionMinima": 8.0 }
    ]
  }
  ```

### CU 13, CU 17 y CU 20–23 — Competencias, factores, preguntas y catálogos de soporte
- `GET /api/competencias?nombre=` — Buscar/listar competencias activas (**CU 12**).
- `POST /api/competencias` — Dar de alta una competencia (**CU 13**).
  Ejemplo de body:
  ```json
  {
    "codigo": "COMP010",
    "nombre": "NEGOCIACION",
    "descripcion": "RESOLUCION DE ACUERDOS"
  }
  ```
- `GET /api/competencias/{codigo}/factores` — Listar factores de una competencia.
- `GET /api/factores?competencia=&nombre=` — Listar factores.
- `POST /api/factores` — Dar de alta un factor asociado a una competencia (**CU 17**).
  Ejemplo de body:
  ```json
  {
    "codigo": "FAC099",
    "nombre": "ADAPTABILIDAD",
    "descripcion": "AJUSTE AL CAMBIO",
    "nroOrden": 3,
    "codigoCompetencia": "COMP003"
  }
  ```
- `GET /api/preguntas?competencia=&factor=&nombre=` — Buscar preguntas con filtros combinados (**CU 20**).
- `POST /api/preguntas` — Dar de alta una pregunta (**CU 21**).
  Ejemplo de body (las ponderaciones deben sumar `10`; `idOpcionRespuesta: 2` corresponde a `VERDADERO_FALSO` en `data.sql`):
  ```json
  {
    "nombre": "GESTION_RIESGOS",
    "textoPregunta": "IDENTIFICAS Y MITIGAS RIESGOS ANTES DE INICIAR UN SPRINT?",
    "descripcion": "PREGUNTA DE PRUEBA",
    "codigoCompetencia": "COMP001",
    "codigoFactor": "FAC001",
    "idOpcionRespuesta": 2,
    "opcionesPregunta": [
      { "orden": 1, "ponderacion": 10.0 },
      { "orden": 2, "ponderacion": 0.0 }
    ]
  }
  ```
- `PUT /api/preguntas/{id}` — Modificar una pregunta (**CU 22**).
- `DELETE /api/preguntas/{id}` — Baja lógica de una pregunta con auditoría (**CU 23**).
- `POST /api/preguntas/generar-ia` — Generar borrador editable de pregunta con IA (**CU 33**). Ejemplo de body: `{"codigoCompetencia":"COMP001","codigoFactor":"FAC001"}`.

### CU 24, CU 29 (y soporte CU 30–31) — Opciones de respuesta
- `GET /api/opciones-respuesta?nombre=` — Buscar escalas/opciones de respuesta (**CU 24**).
- `POST /api/opciones-respuesta` — Dar de alta una opción de respuesta (**CU 29**).
  Ejemplo de body:
  ```json
  {
    "nombre": "ESCALA_3",
    "descripcion": "BAJO A ALTO",
    "items": [
      { "orden": 1, "descripcion": "BAJO" },
      { "orden": 2, "descripcion": "MEDIO" },
      { "orden": 3, "descripcion": "ALTO" }
    ]
  }
  ```
- `PUT /api/opciones-respuesta/{id}` — Modificar una opción de respuesta.
- `DELETE /api/opciones-respuesta/{id}` — Baja lógica de una opción de respuesta.
- `GET /api/opciones-respuesta/{id}/en-uso` — Verificar si la escala está en uso.

### CU 25 — Evaluar candidatos
- `GET /api/evaluacion/candidatos?apellido=&nombre=&nroCandidato=` — Buscar candidatos.
- `POST /api/evaluacion/candidatos/validar` — Validar candidatos sin cuestionario vigente.
- `GET /api/evaluacion/puestos/{idPuesto}/validar` — Validar que el puesto sea evaluable.
- `POST /api/evaluacion/{idPuesto}/vista-previa` — Preparar evaluación y vista previa de claves.
  Ejemplo de body (sobre puesto `idPuesto=2`, `DESARROLLADOR BACKEND`, con candidatos libres `1005` y `1006`):
  ```json
  [
    { "nroCandidato": 1005 },
    { "nroCandidato": 1006 }
  ]
  ```
- `POST /api/evaluacion/{idPuesto}/confirmar/{idVista}` — Confirmar evaluación preparada (devuelve `{"idEvaluacion": ...}` usando el `id` de la vista previa).
- `POST /api/evaluacion/{idPuesto}` — Generar evaluación directa.
- `GET /api/evaluacion/{idEvaluacion}/claves` — Exportar claves de acceso en Excel (`.xls`). Ejemplo:
  ```bash
  curl -X GET http://localhost:8080/api/evaluacion/1/claves \
    -H "Authorization: Bearer <TOKEN_CONSULTOR>" \
    -o claves-evaluacion-1.xls
  ```

### CU 26 — Completar cuestionario
- `GET /api/cuestionario/actual` — Consultar estado e instrucciones del cuestionario del candidato autenticado.
- `POST /api/cuestionario/iniciar` — Iniciar o reanudar el cuestionario.
- `GET /api/cuestionario/bloques/{nroBloque}` — Recuperar preguntas del bloque pendiente.
- `PUT /api/cuestionario/bloques/{nroBloque}` — Guardar respuestas del bloque pendiente (con token de candidato).
  Ejemplo de body:
  ```json
  [
    { "idPregCuest": 1, "idOpcionPregunta": 1 }
  ]
  ```

### CU 28 — Emitir orden de mérito (y soporte CU 08)
- `GET /api/reportes/puestos?codigo=&nombre=&empresa=` — Buscar puestos (**CU 08**).
- `GET /api/reportes/puestos/{idPuesto}/evaluaciones` — Listar evaluaciones de un puesto.
- `GET /api/reportes/puestos/{idPuesto}/orden-merito?evaluacionIds=` — Generar orden de mérito (**CU 28**).
  Ejemplo:
  ```bash
  curl -X GET "http://localhost:8080/api/reportes/puestos/1/orden-merito?evaluacionIds=1" \
    -H "Authorization: Bearer <TOKEN_CONSULTOR>"
  ```
