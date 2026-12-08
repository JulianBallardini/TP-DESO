-- =====================================================
-- USUARIOS CONSULTORES (CU001)
-- =====================================================

INSERT INTO usuario (nombre, activo)
VALUES
('ADMIN', true),
('JUAN', true),
('MARIA', true),
('INACTIVO', false)
ON CONFLICT (nombre) DO NOTHING;

-- =====================================================
-- COMPETENCIAS (CU012 / CU013)
-- =====================================================

INSERT INTO competencia (
	    codigo,
	    nombre,
	    descripcion,
	    activo
)
VALUES
('COMP001', 'GESTION DE PROYECTOS', 'COMPETENCIA TECNICA', true),
('COMP002', 'LEALTAD', 'COMPETENCIA ACTITUDINAL', true),
('COMP003', 'TRABAJO EN EQUIPO', 'COLABORACION Y COMUNICACION EFECTIVA EN EQUIPOS', true),
('COMP004', 'LIDERAZGO', 'CONDUCCION DE EQUIPOS Y TOMA DE DECISIONES', true),
('COMP005', 'INNOVACION', 'CAPACIDAD DE PROPONER SOLUCIONES CREATIVAS', true),
('COMP006', 'COMPETENCIA HISTORICA', 'COMPETENCIA DADA DE BAJA PARA VALIDAR UNICIDAD', false)
ON CONFLICT (codigo) DO NOTHING;

-- =====================================================
-- FACTORES
-- =====================================================

INSERT INTO factor (
	    codigo,
	    nombre,
	    descripcion,
	    nro_orden,
	    activo,
	    codigo_competencia
)
VALUES
('FAC001', 'GESTION DEL ALCANCE', 'GESTION DEL ALCANCE', 1, true, 'COMP001'),
('FAC002', 'GESTION DEL TIEMPO', 'GESTION DEL TIEMPO', 2, true, 'COMP001'),
('FAC003', 'CREDIBILIDAD', 'CREDIBILIDAD PROFESIONAL', 1, true, 'COMP002'),
('FAC004', 'COMPROMISO', 'COMPROMISO ORGANIZACIONAL', 2, true, 'COMP002'),
('FAC005', 'COLABORACION', 'TRABAJO COLABORATIVO INTERDISCIPLINARIO', 1, true, 'COMP003'),
('FAC006', 'COMUNICACION', 'COMUNICACION ASERTIVA Y FEEDBACK', 2, true, 'COMP003'),
('FAC007', 'TOMA DE DECISIONES', 'DECISIONES BAJO PRESION (1 SOLA PREGUNTA)', 1, true, 'COMP004')
ON CONFLICT (codigo) DO NOTHING;

-- =====================================================
-- OPCIONES DE RESPUESTA (CU024 / CU029)
-- =====================================================

INSERT INTO opcion_respuesta (
	    nombre,
	    descripcion,
	    activo
)
VALUES
('ESCALA_5', 'MALO A EXCELENTE', true),
('VERDADERO_FALSO', 'OPCIONES BINARIAS', true),
('ESCALA_FRECUENCIA', 'ESCALA DE FRECUENCIA DE 4 NIVELES', true)
ON CONFLICT (nombre) DO NOTHING;

-- =====================================================
-- ITEMS ESCALA_5
-- =====================================================

INSERT INTO item_opcion_respuesta (orden, descripcion, id_opcion_respuesta)
SELECT item.orden, item.descripcion, o.id_opcion_respuesta
FROM opcion_respuesta o
CROSS JOIN (VALUES
    (1, 'MALO'),
    (2, 'REGULAR'),
    (3, 'BUENO'),
    (4, 'MUY BUENO'),
    (5, 'EXCELENTE')
) AS item(orden, descripcion)
WHERE o.nombre = 'ESCALA_5'
  AND NOT EXISTS (
      SELECT 1 FROM item_opcion_respuesta i
      WHERE i.id_opcion_respuesta = o.id_opcion_respuesta AND i.orden = item.orden
  );

-- =====================================================
-- ITEMS VERDADERO/FALSO
-- =====================================================

INSERT INTO item_opcion_respuesta (orden, descripcion, id_opcion_respuesta)
SELECT item.orden, item.descripcion, o.id_opcion_respuesta
FROM opcion_respuesta o
CROSS JOIN (VALUES
    (1, 'VERDADERO'),
    (2, 'FALSO')
) AS item(orden, descripcion)
WHERE o.nombre = 'VERDADERO_FALSO'
  AND NOT EXISTS (
      SELECT 1 FROM item_opcion_respuesta i
      WHERE i.id_opcion_respuesta = o.id_opcion_respuesta AND i.orden = item.orden
  );

-- =====================================================
-- ITEMS ESCALA_FRECUENCIA
-- =====================================================

INSERT INTO item_opcion_respuesta (orden, descripcion, id_opcion_respuesta)
SELECT item.orden, item.descripcion, o.id_opcion_respuesta
FROM opcion_respuesta o
CROSS JOIN (VALUES
    (1, 'NUNCA'),
    (2, 'A VECES'),
    (3, 'FRECUENTEMENTE'),
    (4, 'SIEMPRE')
) AS item(orden, descripcion)
WHERE o.nombre = 'ESCALA_FRECUENCIA'
  AND NOT EXISTS (
      SELECT 1 FROM item_opcion_respuesta i
      WHERE i.id_opcion_respuesta = o.id_opcion_respuesta AND i.orden = item.orden
  );

-- =====================================================
-- PREGUNTAS (CU020-CU023 / CU025 / CU026)
-- =====================================================

INSERT INTO pregunta (nombre, texto_pregunta, descripcion, activo, codigo_factor, id_opcion_respuesta)
SELECT p.nombre, p.texto, p.descripcion, true, p.factor, escala.id_opcion_respuesta
FROM opcion_respuesta escala
CROSS JOIN (VALUES
    ('WBS', 'LA DESCOMPOSICION DE ESTRUCTURA DE TRABAJO FORMA PARTE DE LA DEFINICION DEL ALCANCE?', 'PREGUNTA DE PRUEBA', 'FAC001'),
    ('LINEA_BASE', 'CUANDO SE DEFINE UN ALCANCE DEBE DEFINIRSE UNA LINEA BASE DE REQUERIMIENTOS?', 'PREGUNTA DE PRUEBA', 'FAC001'),
    ('VALOR_GANADO', 'EL VALOR GANADO PERMITE PREDECIR CUANTO DINERO SE GASTARA EN UN PROYECTO?', 'PREGUNTA DE PRUEBA', 'FAC002'),
    ('RUTA_CRITICA', 'EL METODO DE LA RUTA CRITICA DETERMINA LA DURACION MINIMA ESTIMADA DE UN PROYECTO?', 'COMPLETA 2 PREGUNTAS EN FAC002', 'FAC002'),
    ('CONFIDENCIALIDAD', 'MANTENGO LA CONFIDENCIALIDAD DE LA INFORMACION DEL EQUIPO.', 'PREGUNTA DE PRUEBA', 'FAC003'),
    ('COMPROMISOS', 'CUMPLO LOS ACUERDOS QUE ASUMO CON MIS COMPANEROS.', 'PREGUNTA DE PRUEBA', 'FAC003'),
    ('DECISION_PRESION', 'TOMO DECISIONES RAPIDAS Y FUNDADAS EN ESCENARIOS DE ALTA INCERTIDUMBRE?', 'UNICA PREGUNTA DE COMP004 (NO EVALUABLE)', 'FAC007')
) AS p(nombre, texto, descripcion, factor)
WHERE escala.nombre = 'VERDADERO_FALSO'
  AND NOT EXISTS (
      SELECT 1 FROM pregunta pr WHERE pr.nombre = p.nombre AND pr.codigo_factor = p.factor
  );

INSERT INTO pregunta (nombre, texto_pregunta, descripcion, activo, codigo_factor, id_opcion_respuesta)
SELECT p.nombre, p.texto, p.descripcion, true, p.factor, escala.id_opcion_respuesta
FROM opcion_respuesta escala
CROSS JOIN (VALUES
    ('ESCUCHA_ACTIVA', 'CON QUE FRECUENCIA ESCUCHAS LAS PROPUESTAS DE TU EQUIPO ANTES DE DECIDIR?', 'PREGUNTA DE COLABORACION', 'FAC005'),
    ('APOYO_EQUIPO', 'CON QUE NIVEL DE DISPOSICION ASISTIS A UN COMPANERO CON RETRASOS EN SUS TAREAS?', 'PREGUNTA DE COLABORACION', 'FAC005'),
    ('FEEDBACK_CLARO', 'COMO EVALUAS TU CAPACIDAD PARA BRINDAR RETROALIMENTACION CONSTRUCTIVA?', 'PREGUNTA DE COMUNICACION', 'FAC006'),
    ('COMUNICACION_ASERTIVA', 'COMO CALIFICAS TU CLARIDAD AL COMUNICAR RIESGOS Y BLOQUEOS?', 'PREGUNTA DE COMUNICACION', 'FAC006')
) AS p(nombre, texto, descripcion, factor)
WHERE escala.nombre = 'ESCALA_5'
  AND NOT EXISTS (
      SELECT 1 FROM pregunta pr WHERE pr.nombre = p.nombre AND pr.codigo_factor = p.factor
  );

-- Ponderaciones VERDADERO_FALSO (suma = 10)
INSERT INTO opcion_pregunta (id_pregunta, id_item_opcion_respuesta, ponderacion)
SELECT pregunta.id_pregunta, item.id_item,
    CASE WHEN item.orden = 1 THEN 10.0 ELSE 0.0 END
FROM pregunta
JOIN item_opcion_respuesta item ON item.id_opcion_respuesta = pregunta.id_opcion_respuesta
WHERE pregunta.nombre IN ('WBS', 'LINEA_BASE', 'VALOR_GANADO', 'RUTA_CRITICA', 'CONFIDENCIALIDAD', 'COMPROMISOS', 'DECISION_PRESION')
  AND NOT EXISTS (
      SELECT 1 FROM opcion_pregunta op
      WHERE op.id_pregunta = pregunta.id_pregunta AND op.id_item_opcion_respuesta = item.id_item
  );

-- Ponderaciones ESCALA_5 (0 + 1 + 2 + 3 + 4 = 10)
INSERT INTO opcion_pregunta (id_pregunta, id_item_opcion_respuesta, ponderacion)
SELECT pregunta.id_pregunta, item.id_item, (item.orden - 1)::double precision
FROM pregunta
JOIN item_opcion_respuesta item ON item.id_opcion_respuesta = pregunta.id_opcion_respuesta
WHERE pregunta.nombre IN ('ESCUCHA_ACTIVA', 'APOYO_EQUIPO', 'FEEDBACK_CLARO', 'COMUNICACION_ASERTIVA')
  AND NOT EXISTS (
      SELECT 1 FROM opcion_pregunta op
      WHERE op.id_pregunta = pregunta.id_pregunta AND op.id_item_opcion_respuesta = item.id_item
  );

-- =====================================================
-- EMPRESAS Y PUESTOS (CU008 / CU025 / CU028)
-- =====================================================

INSERT INTO puesto (codigo, nombre, descripcion, empresa, activo)
VALUES
('P001', 'ANALISTA DE DATOS', 'PUESTO DE PRUEBA PARA CU028', 'GRINGOTTS', true),
('P002', 'DESARROLLADOR BACKEND', 'PUESTO EVALUABLE SIN EVALUACIONES PREVIAS', 'WAYNE ENTERPRISES', true),
('P003', 'ARQUITECTO DE SOFTWARE', 'PUESTO EVALUABLE CON TODOS LOS ESTADOS Y EMPATE', 'STARK INDUSTRIES', true),
('P004', 'LIDER DE PROYECTO', 'PUESTO NO EVALUABLE: COMP004 TIENE MENOS DE 2 PREGUNTAS', 'WAYNE ENTERPRISES', true),
('P005', 'DIRECTOR DE INNOVACION', 'PUESTO NO EVALUABLE: COMP005 SIN FACTORES NI PREGUNTAS', 'UMBRELLA CORP', true),
('P006', 'PUESTO CERRADO', 'PUESTO INACTIVO PARA PRUEBAS DE BUSQUEDA', 'UMBRELLA CORP', false)
ON CONFLICT (codigo) DO NOTHING;

-- Características P001 (COMP001: 7.0, COMP002: 6.0)
INSERT INTO caracteristica_puesto (ponderacion_minima, id_puesto, codigo_competencia)
SELECT cp.minima, p.id_puesto, cp.competencia
FROM puesto p
CROSS JOIN (VALUES
    ('COMP001', 7.0),
    ('COMP002', 6.0)
) AS cp(competencia, minima)
WHERE p.codigo = 'P001'
  AND NOT EXISTS (
      SELECT 1 FROM caracteristica_puesto x
      WHERE x.id_puesto = p.id_puesto AND x.codigo_competencia = cp.competencia
  );

-- Características P002 (COMP001: 6.0, COMP003: 7.0)
INSERT INTO caracteristica_puesto (ponderacion_minima, id_puesto, codigo_competencia)
SELECT cp.minima, p.id_puesto, cp.competencia
FROM puesto p
CROSS JOIN (VALUES
    ('COMP001', 6.0),
    ('COMP003', 7.0)
) AS cp(competencia, minima)
WHERE p.codigo = 'P002'
  AND NOT EXISTS (
      SELECT 1 FROM caracteristica_puesto x
      WHERE x.id_puesto = p.id_puesto AND x.codigo_competencia = cp.competencia
  );

-- Características P003 (COMP001: 7.0, COMP002: 6.0, COMP003: 7.0)
INSERT INTO caracteristica_puesto (ponderacion_minima, id_puesto, codigo_competencia)
SELECT cp.minima, p.id_puesto, cp.competencia
FROM puesto p
CROSS JOIN (VALUES
    ('COMP001', 7.0),
    ('COMP002', 6.0),
    ('COMP003', 7.0)
) AS cp(competencia, minima)
WHERE p.codigo = 'P003'
  AND NOT EXISTS (
      SELECT 1 FROM caracteristica_puesto x
      WHERE x.id_puesto = p.id_puesto AND x.codigo_competencia = cp.competencia
  );

-- Características P004 (COMP001: 7.0, COMP004: 7.0 - no evaluable)
INSERT INTO caracteristica_puesto (ponderacion_minima, id_puesto, codigo_competencia)
SELECT cp.minima, p.id_puesto, cp.competencia
FROM puesto p
CROSS JOIN (VALUES
    ('COMP001', 7.0),
    ('COMP004', 7.0)
) AS cp(competencia, minima)
WHERE p.codigo = 'P004'
  AND NOT EXISTS (
      SELECT 1 FROM caracteristica_puesto x
      WHERE x.id_puesto = p.id_puesto AND x.codigo_competencia = cp.competencia
  );

-- Características P005 (COMP005: 8.0 - sin factores/preguntas)
INSERT INTO caracteristica_puesto (ponderacion_minima, id_puesto, codigo_competencia)
SELECT 8.0, p.id_puesto, 'COMP005'
FROM puesto p
WHERE p.codigo = 'P005'
  AND NOT EXISTS (
      SELECT 1 FROM caracteristica_puesto x
      WHERE x.id_puesto = p.id_puesto AND x.codigo_competencia = 'COMP005'
  );

-- =====================================================
-- CANDIDATOS DE PRUEBA (CU001 / CU025 / CU026 / CU028)
-- =====================================================

INSERT INTO candidato (nro_candidato, apellido, nombre, nro_documento, tipo_documento, eliminado)
VALUES
-- Candidatos base P001 (CU028)
(1001, 'LOPEZ', 'ANDREA', '30567890', 'DNI', false),
(1002, 'SANCHEZ', 'DIEGO', '33445566', 'DNI', false),
(1003, 'GOMEZ', 'LAURA', '32123456', 'DNI', false),
(1004, 'RODRIGUEZ', 'MARTIN', '29667147', 'DNI', false),
-- Candidatos libres (sin cuestionario vigente -> asertivo CU025)
(1005, 'FERNANDEZ', 'SOFIA', '35111222', 'DNI', false),
(1006, 'PEREZ', 'LUCAS', '36222333', 'DNI', false),
(1007, 'MARTINEZ', 'VALENTINA', '37333444', 'DNI', false),
(1008, 'GARCIA', 'MATEO', '18444555', 'LE', false),
(1009, 'DIAZ', 'CAMILA', '90555666', 'PP', false),
-- Candidatos con cuestionarios para CU001/CU026 y bloqueos CU025 / CU028 P003
(1010, 'TORRES', 'JULIAN', '38101010', 'DNI', false),
(1011, 'RUIZ', 'FLORENCIA', '38111111', 'DNI', false),
(1012, 'MORALES', 'NICOLAS', '38121212', 'DNI', false),
(1013, 'CASTRO', 'MELINA', '38131313', 'DNI', false),
(1014, 'SILVA', 'TOMAS', '38141414', 'DNI', false),
(1015, 'ALVAREZ', 'PAULA', '38151515', 'DNI', false),
(1016, 'HERRERA', 'BRUNO', '38161616', 'DNI', false),
(1017, 'MEDINA', 'CARLA', '38171717', 'DNI', false),
-- Candidato eliminado lógicamente (no debe aparecer en búsquedas)
(1018, 'SUAREZ', 'MARCOS', '38181818', 'DNI', true)
ON CONFLICT (nro_candidato) DO NOTHING;

-- =====================================================
-- EVALUACIONES DE PRUEBA
-- =====================================================

-- P001: Tanda 1 (original)
INSERT INTO evaluacion (nombre_evaluacion, descripcion, fecha_creacion, activo, id_puesto, id_usuario)
SELECT 'EVALUACION ANALISTA 2026', 'EVALUACION DE PRUEBA CU028', CURRENT_DATE, true, p.id_puesto, u.id_usuario
FROM puesto p, usuario u
WHERE p.codigo = 'P001' AND u.nombre = 'ADMIN'
  AND NOT EXISTS (
      SELECT 1 FROM evaluacion e WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026'
  );

-- P001: Tanda 2 (permite probar selección múltiple de evaluaciones en CU028)
INSERT INTO evaluacion (nombre_evaluacion, descripcion, fecha_creacion, activo, id_puesto, id_usuario)
SELECT 'EVALUACION ANALISTA 2026 - TANDA 2', 'SEGUNDA TANDA P001 PARA CU028 Y CU026', CURRENT_DATE, true, p.id_puesto, u.id_usuario
FROM puesto p, usuario u
WHERE p.codigo = 'P001' AND u.nombre = 'MARIA'
  AND NOT EXISTS (
      SELECT 1 FROM evaluacion e WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026 - TANDA 2'
  );

-- P003: Evaluación vigente con todos los estados y empate #1/#1
INSERT INTO evaluacion (nombre_evaluacion, descripcion, fecha_creacion, activo, id_puesto, id_usuario)
SELECT 'EVALUACION ARQUITECTO 2026', 'EVALUACION COMPLETA STARK INDUSTRIES', CURRENT_DATE, true, p.id_puesto, u.id_usuario
FROM puesto p, usuario u
WHERE p.codigo = 'P003' AND u.nombre = 'JUAN'
  AND NOT EXISTS (
      SELECT 1 FROM evaluacion e WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  );

-- P003: Evaluación vencida (creada hace 20 días > DIAS_MAXIMO_CUESTIONARIO_ACTIVO = 15)
INSERT INTO evaluacion (nombre_evaluacion, descripcion, fecha_creacion, activo, id_puesto, id_usuario)
SELECT 'EVALUACION ARQUITECTO VENCIDA', 'EVALUACION CON PLAZO DE INICIO VENCIDO', CURRENT_DATE - 20, true, p.id_puesto, u.id_usuario
FROM puesto p, usuario u
WHERE p.codigo = 'P003' AND u.nombre = 'ADMIN'
  AND NOT EXISTS (
      SELECT 1 FROM evaluacion e WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO VENCIDA'
  );

-- =====================================================
-- CUESTIONARIOS DE PRUEBA
-- =====================================================

-- P001 / EVALUACION ANALISTA 2026 (1001-1004 originales)
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, id_evaluacion, nro_candidato)
SELECT 'CLAVE_CU028_1', 'COMPLETO', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '1 hour', NOW() - INTERVAL '1 hour', 1, e.id_evaluacion, 1001
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'CLAVE_CU028_1');

INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, id_evaluacion, nro_candidato)
SELECT 'CLAVE_CU028_2', 'COMPLETO', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '2 hours', NOW() - INTERVAL '2 hours', 2, e.id_evaluacion, 1002
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'CLAVE_CU028_2');

INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, id_evaluacion, nro_candidato)
SELECT 'CLAVE_CU028_3', 'COMPLETO', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '3 hours', 3, e.id_evaluacion, 1003
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'CLAVE_CU028_3');

INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, id_evaluacion, nro_candidato)
SELECT 'CLAVE_CU028_4', 'INCOMPLETO', NOW() - INTERVAL '1 day', NULL, NOW() - INTERVAL '12 hours', 2, e.id_evaluacion, 1004
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'CLAVE_CU028_4');

-- 1010: ACTIVO listo para responder en P003 (CU026 asertivo + bloqueo CU025)
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'ACTIVO01', 'ACTIVO', NULL, NULL, NULL, 0, 5, 60, e.id_evaluacion, 1010
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'ACTIVO01');

-- 1011: ACTIVO listo para responder en P001 Tanda 2 (CU026 asertivo + bloqueo CU025)
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'ACTIVO02', 'ACTIVO', NULL, NULL, NULL, 0, 5, 60, e.id_evaluacion, 1011
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ANALISTA 2026 - TANDA 2'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'ACTIVO02');

-- 1012: ACTIVO con fecha_creacion vencida (20 días > 15) -> al iniciar en CU026 pasa a SIN_CONTESTAR
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'VENCID01', 'ACTIVO', NULL, NULL, NULL, 0, 5, 60, e.id_evaluacion, 1012
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO VENCIDA'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'VENCID01');

-- 1013: EN_PROCESO con tiempo máximo excedido (90 min > 60 min) -> en CU026 pasa a INCOMPLETO
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'TIEMPO01', 'EN_PROCESO', NOW() - INTERVAL '90 minutes', NULL, NOW() - INTERVAL '80 minutes', 1, 5, 60, e.id_evaluacion, 1013
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'TIEMPO01');

-- 1014: EN_PROCESO con cantidad máxima de accesos alcanzada (5 / 5) -> en CU026 pasa a INCOMPLETO
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'ACCESO01', 'EN_PROCESO', NOW() - INTERVAL '10 minutes', NULL, NOW() - INTERVAL '5 minutes', 5, 5, 60, e.id_evaluacion, 1014
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'ACCESO01');

-- 1015 y 1016: COMPLETO con puntaje idéntico (9.0 / 9.0 / 9.0) -> empate #1 en P003
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'COMPLE01', 'COMPLETO', NOW() - INTERVAL '5 hours', NOW() - INTERVAL '4 hours', NOW() - INTERVAL '4 hours', 1, 5, 60, e.id_evaluacion, 1015
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'COMPLE01');

INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'COMPLE02', 'COMPLETO', NOW() - INTERVAL '6 hours', NOW() - INTERVAL '5 hours', NOW() - INTERVAL '5 hours', 2, 5, 60, e.id_evaluacion, 1016
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'COMPLE02');

-- 1017: SIN_CONTESTAR ya cerrado (CU026 negativo + sección Sin Contestar en CU028)
INSERT INTO cuestionario (clave, estado, fecha_hora_inicio, fecha_hora_fin, fecha_hora_ultimo_ingreso, cantidad_accesos, maximo_accesos, tiempo_maximo, id_evaluacion, nro_candidato)
SELECT 'SINCON01', 'SIN_CONTESTAR', NULL, NULL, NULL, 0, 5, 60, e.id_evaluacion, 1017
FROM evaluacion e
WHERE e.nombre_evaluacion = 'EVALUACION ARQUITECTO 2026'
  AND NOT EXISTS (SELECT 1 FROM cuestionario q WHERE q.clave = 'SINCON01');

-- =====================================================
-- RESULTADOS POR COMPETENCIA (COMPLETOS P001 y P003)
-- =====================================================

INSERT INTO resultado_competencia (puntaje_obtenido, id_cuestionario, codigo_competencia)
SELECT r.puntaje, q.id_cuestionario, r.competencia
FROM cuestionario q
JOIN (VALUES
    ('CLAVE_CU028_1', 'COMP001', 9.0),
    ('CLAVE_CU028_1', 'COMP002', 9.0),
    ('CLAVE_CU028_2', 'COMP001', 7.5),
    ('CLAVE_CU028_2', 'COMP002', 7.5),
    ('CLAVE_CU028_3', 'COMP001', 9.0),
    ('CLAVE_CU028_3', 'COMP002', 5.0),
    ('COMPLE01', 'COMP001', 9.0),
    ('COMPLE01', 'COMP002', 9.0),
    ('COMPLE01', 'COMP003', 9.0),
    ('COMPLE02', 'COMP001', 9.0),
    ('COMPLE02', 'COMP002', 9.0),
    ('COMPLE02', 'COMP003', 9.0)
) AS r(clave, competencia, puntaje) ON r.clave = q.clave
WHERE NOT EXISTS (
    SELECT 1 FROM resultado_competencia rc
    WHERE rc.id_cuestionario = q.id_cuestionario AND rc.codigo_competencia = r.competencia
);

-- =====================================================
-- CONFIGURACION DEL SISTEMA
-- =====================================================

INSERT INTO configuracion_sistema (clave, valor, descripcion)
VALUES
    ('DIAS_MAXIMO_CUESTIONARIO_ACTIVO', '15', 'Dias maximos para iniciar cuestionario'),
    ('CANTIDAD_PREGUNTAS_BLOQUE', '2', 'Cantidad de preguntas por bloque'),
    ('INSTRUCCIONES_CUESTIONARIO',
     'Respondé todas las preguntas de cada bloque antes de avanzar. Elegí una sola opción por pregunta. Si salís, podés retomar desde el bloque pendiente mientras no superes los límites de tiempo o accesos.',
     'Instrucciones para el candidato'),
    ('MINUTOS_MAXIMO_CUESTIONARIO', '60', 'Tiempo máximo desde el primer inicio, en minutos'),
    ('MAXIMO_ACCESOS_CUESTIONARIO', '5', 'Cantidad máxima de ingresos al cuestionario')
ON CONFLICT (clave) DO NOTHING;
