# TP-DESO — Sistema de Evaluación de Candidatos (Grupo 30)

Aplicación full-stack para la gestión y evaluación de candidatos en procesos de selección para puestos de trabajo, desarrollada para **Desarrollo de Software (DESO 2026)** como extensión de la implementación realizada en **Diseño de Sistemas de Información (DDS 2026)** de la UTN.

- **Enunciado DESO 2026:** [`docs/DESO - Enunciado TP 2026.pdf`](docs/DESO%20-%20Enunciado%20TP%202026.pdf)
- **Documentación y diagramas DDS:** [`docs/README.md`](docs/README.md)
- **Guía paso a paso de ejecución:** [`GUIA_EJECUCION.md`](GUIA_EJECUCION.md)

## Estado general del proyecto

- **Base de datos:** PostgreSQL 17 mediante Docker ([`database/docker-compose.yml`](database/docker-compose.yml)), con esquema actualmente generado por Hibernate (`ddl-auto=create`) y datos iniciales en [`backend/src/main/resources/data.sql`](backend/src/main/resources/data.sql).
- **Backend:** API REST en Spring Boot 4.1.3 (Java 21), Spring Data JPA, Spring Security (JWT stateless), Validation, OpenAPI/Swagger, Apache POI, PostgreSQL Driver y Lombok, en el paquete `com.g14.capitalhumano`.
- **Frontend:** Aplicación web en Next.js 15 (`15.5.29`), React 19 (`19.1.0`), TypeScript 5 y Tailwind CSS 4 en [`frontend/`](frontend/).
- **Pruebas:** Suite de 18 clases de prueba en `backend/src/test/` (126 ejecuciones documentadas con PostgreSQL) detalladas en [`docs/pruebas-backend-por-capa.md`](docs/pruebas-backend-por-capa.md).
- **Documentación:** Diagramas (DER, clases, secuencia), enunciados y devoluciones en [`docs/README.md`](docs/README.md).

## Estado de implementación — Casos de Uso (DESO 2026)

| CU | Caso de uso | Backend | Frontend | Estado / Notas |
| --- | --- | --- | --- | --- |
| **CU 01** | Autenticar usuario | ✅ (`AuthController`, `GestorAutenticacionImpl`, JWT + LDAP simulado) | ✅ (`/login`, requerido) | Completo |
| **CU 06** | Importar candidatos | ✅ (`CandidatoController`, `GestorCandidatos`, `CandidatoCSVAdapter`) | ❌ (requerido) | Backend completo; falta la pantalla en Next.js |
| **CU 09** | Dar de alta puesto | ❌ (`GestorPuestos.altaPuesto` lanza `UnsupportedOperationException`, sin `POST`) | ❌ (requerido) | Pendiente (Back + Front) |
| **CU 13** | Dar de alta competencia | ❌ (solo consulta `GET /api/competencias`) | ➖ (no exigido en mínimo Front) | Pendiente (Back; Front opcional) |
| **CU 17** | Dar de alta factor | ❌ (solo consulta `GET /api/factores` y `GET /api/competencias/{codigo}/factores`) | ➖ (no exigido en mínimo Front) | Pendiente (Back; Front opcional) |
| **CU 20** | Gestionar preguntas | ✅ (`GET /api/preguntas`, filtros combinados) | ✅ (`/consultores/preguntas`, requerido) | Completo |
| **CU 21** | Dar de alta pregunta | ✅ (`POST /api/preguntas`, cascada competencia/factor y ponderaciones que suman 10) | ✅ (`/consultores/preguntas/nueva`, requerido) | Completo |
| **CU 22** | Modificar pregunta | ✅ (`PUT /api/preguntas/{id}`) | ✅ (`ModalEditarPregunta`, requerido) | Completo |
| **CU 23** | Dar de baja pregunta | ✅ (`DELETE /api/preguntas/{id}`, baja lógica con auditoría) | ✅ (`/consultores/preguntas`, requerido) | Completo |
| **CU 24** | Gestionar opciones de respuesta | ✅ (`GET`, `PUT`, `DELETE /api/opciones-respuesta`, `GestorOpcionesRespuesta`) | ❌ (requerido; hoy solo se consumen en el alta/edición de preguntas) | Parcial (falta Front) |
| **CU 29** | Dar de alta opción de respuesta | ✅ (`POST /api/opciones-respuesta`, `GestorOpcionesRespuesta.altaOpcion`) | ❌ (requerido) | Parcial (falta Front) |
| **CU 25** | Evaluar candidatos | ✅ (`EvaluacionController`, vista previa, confirmación, claves y exportación Excel) | ✅ (`/consultores/evaluar-candidatos`, requerido) | Completo |
| **CU 26** | Completar cuestionario | ✅ (`CuestionarioController`, bloques, tiempo máximo y control de accesos) | ✅ (`/cuestionario`, requerido) | Completo |
| **CU 28** | Emitir orden de mérito | ✅ (`ReporteController`, `GestorPuestos.buscarPuestos`, `GestorReportes`) | ✅ (`/consultores/orden-merito`, con impresión, requerido) | Completo |
| **CU 33** | Generar pregunta con IA *(opcional)* | ❌ (método comentado en `GestorPreguntas`) | ❌ (opcional) | Opcional (pendiente) |

> **Nota sobre CUs de soporte ya implementados en backend:** búsqueda de puestos (**CU 08**, `GET /api/reportes/puestos`) y modificación/baja de opciones de respuesta (**CU 30/31**, `PUT` y `DELETE /api/opciones-respuesta/{id}`).

## Implementado vs. Pendiente (Requisitos del TP DESO)

### Ya implementado (base de DDS)

- [x] Arquitectura en capas con separación entre controladores REST (`controller/`), lógica de negocio (`service/`) y acceso a datos mediante patrón DAO (`dao/` + `repository/`).
- [x] Base de datos relacional PostgreSQL 17 con Docker Compose y datos iniciales (`backend/src/main/resources/data.sql`).
- [x] Autenticación con JWT stateless para consultores y candidatos (CU 01).
- [x] Flujo completo (Back + Front) de CU 01, CU 20, CU 21, CU 22, CU 23, CU 25, CU 26 y CU 28.
- [x] Backend completo de opciones de respuesta (CU 24, CU 29 y soporte de CU 30/31).
- [x] Backend de CU 06: importación de candidatos desde CSV (patrón Adapter, todo o nada, con estadística de creados/actualizados/eliminados).
- [x] Documentación OpenAPI / Swagger UI en el backend.
- [x] Suite de pruebas unitarias, HTTP, de repositorios e integración (18 clases de prueba en `backend/src/test/`).
- [x] Diagramas de clases, secuencia y DER en [`docs/`](docs/README.md).

### Pendiente para completar DESO

- [ ] **CU 06 (Importar candidatos) — Frontend:** pantalla en Next.js que consuma `POST /api/candidatos/importar` (el backend ya está implementado).
- [ ] **CU 09 (Dar de alta puesto):** implementar `GestorPuestos.altaPuesto`, endpoint REST y pantalla en Next.js.
- [ ] **CU 13 (Dar de alta competencia):** implementar servicio/gestor y endpoint `POST` en backend.
- [ ] **CU 17 (Dar de alta factor):** implementar servicio/gestor y endpoint `POST` en backend.
- [ ] **CU 24 y CU 29 en Frontend (Next.js):** construir las pantallas de gestión y alta de opciones de respuesta conectadas a `/api/opciones-respuesta`.
- [ ] **Cuatro patrones de diseño:** seleccionar, implementar y documentar explícitamente 4 patrones de diseño adicionales (además de DAO).
- [ ] **Scripts SQL de entrega (DDL + Seed):** proveer el script explícito de creación de tablas (en [`database/scripts/`](database/scripts/), hoy vacío porque Hibernate usa `ddl-auto=create`) y ampliar `data.sql` con datos suficientes para probar todos los CUs de DESO.
- [ ] **Cobertura de tests unitarios (≥ 80% en al menos 3 archivos de `service/`):** configurar reporte de cobertura (por ejemplo, plugin JaCoCo en `backend/pom.xml`), verificar el mínimo en 3 servicios con JUnit 5 + Mockito y agregar tests unitarios para los nuevos casos de uso.
- [ ] **Endpoints y documentación final:** completar la sección de endpoints de ejemplo al incorporar CU 06, CU 09, CU 13 y CU 17.
- [ ] *(Opcional)* **CU 33 (Generar pregunta con IA)**, Javadoc en clases/métodos y revisión de prácticas valoradas (principios SOLID, `Optional`/Generics/interfaces funcionales/`java.time`, Gitflow o Feature Branch con Conventional Commits).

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
│   │   ├── controller/      # Pregunta, Competencia, OpcionRespuesta, Evaluacion, Cuestionario, Reporte
│   │   ├── dao/             # Interfaces DAO
│   │   ├── dto/             # DTOs de entrada/salida
│   │   ├── entity/          # Entidades JPA
│   │   ├── exception/       # GlobalExceptionHandler y excepciones de negocio
│   │   ├── repository/      # Implementaciones JPA de los DAO
│   │   └── service/         # Gestores de negocio
│   ├── src/main/resources/
│   │   ├── application.properties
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
│   ├── docker-compose.yml   # Servicios postgres y pgadmin
│   └── scripts/             # Carpeta destinada a scripts SQL de entrega
├── docs/                    # Enunciados, DER, diagramas de clases, secuencia, entregas y pruebas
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

> **Nota:** Con la configuración actual (`spring.jpa.hibernate.ddl-auto=create` y `spring.sql.init.mode=always`), el esquema de tablas y los datos iniciales (`backend/src/main/resources/data.sql`) se cargan automáticamente al iniciar el backend.

### 2. Backend (Spring Boot)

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

- **Consultor:** usuario `ADMIN` (o `JUAN`), contraseña `admin123` (`app.ldap.enabled=false`).
- **Candidato:** tipo y número de documento junto con la clave generada al crear una evaluación desde **CU 25**, o utilizando los cuestionarios precargados en `backend/src/main/resources/data.sql`.
- **Puesto de prueba para CU 28:** código `P001` (`ANALISTA DE DATOS`, empresa `GRINGOTTS`).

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

## Endpoints REST por Caso de Uso

Base URL local: `http://localhost:8080` (documentación interactiva en `/swagger-ui.html`).

### CU 01 — Autenticar usuario
- `POST /api/auth/consultor` — Login de consultor (devuelve JWT).
- `POST /api/auth/candidato` — Login de candidato por documento y clave (devuelve JWT).
- `POST /api/auth/logout` — Cierre de sesión.
- `GET /api/auth/me` — Datos del usuario autenticado.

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

### CU 20–23 — Preguntas y catálogos de soporte
- `GET /api/preguntas?competencia=&factor=&nombre=` — Buscar preguntas con filtros combinados (**CU 20**).
- `POST /api/preguntas` — Dar de alta una pregunta (**CU 21**).
- `PUT /api/preguntas/{id}` — Modificar una pregunta (**CU 22**).
- `DELETE /api/preguntas/{id}` — Baja lógica de una pregunta con auditoría (**CU 23**).
- `GET /api/competencias?nombre=` — Listar competencias activas.
- `GET /api/competencias/{codigo}/factores` — Listar factores de una competencia.
- `GET /api/factores?competencia=&nombre=` — Listar factores.

### CU 24, CU 29 (y soporte CU 30–31) — Opciones de respuesta
- `GET /api/opciones-respuesta?nombre=` — Buscar escalas/opciones de respuesta (**CU 24**).
- `POST /api/opciones-respuesta` — Dar de alta una opción de respuesta (**CU 29**).
- `PUT /api/opciones-respuesta/{id}` — Modificar una opción de respuesta.
- `DELETE /api/opciones-respuesta/{id}` — Baja lógica de una opción de respuesta.
- `GET /api/opciones-respuesta/{id}/en-uso` — Verificar si la escala está en uso.

### CU 25 — Evaluar candidatos
- `GET /api/evaluacion/candidatos?apellido=&nombre=&nroCandidato=` — Buscar candidatos.
- `POST /api/evaluacion/candidatos/validar` — Validar candidatos sin cuestionario vigente.
- `GET /api/evaluacion/puestos/{idPuesto}/validar` — Validar que el puesto sea evaluable.
- `POST /api/evaluacion/{idPuesto}/vista-previa` — Preparar evaluación y vista previa de claves.
- `POST /api/evaluacion/{idPuesto}/confirmar/{idVista}` — Confirmar evaluación preparada.
- `POST /api/evaluacion/{idPuesto}` — Generar evaluación directa.
- `GET /api/evaluacion/{idEvaluacion}/claves` — Exportar claves de acceso en Excel.

### CU 26 — Completar cuestionario
- `GET /api/cuestionario/actual` — Consultar estado e instrucciones del cuestionario del candidato autenticado.
- `POST /api/cuestionario/iniciar` — Iniciar o reanudar el cuestionario.
- `GET /api/cuestionario/bloques/{nroBloque}` — Recuperar preguntas del bloque pendiente.
- `PUT /api/cuestionario/bloques/{nroBloque}` — Guardar respuestas del bloque pendiente.

### CU 28 — Emitir orden de mérito (y soporte CU 08)
- `GET /api/reportes/puestos?codigo=&nombre=&empresa=` — Buscar puestos (**CU 08**).
- `GET /api/reportes/puestos/{idPuesto}/evaluaciones` — Listar evaluaciones de un puesto.
- `GET /api/reportes/puestos/{idPuesto}/orden-merito?evaluacionIds=` — Generar orden de mérito (**CU 28**).

### Casos de uso pendientes de definir/implementar en la API
- **CU 06:** Importar candidatos.
- **CU 09:** Dar de alta puesto.
- **CU 13:** Dar de alta competencia.
- **CU 17:** Dar de alta factor.
- **CU 33 *(opcional)*:** Generar pregunta con IA.
