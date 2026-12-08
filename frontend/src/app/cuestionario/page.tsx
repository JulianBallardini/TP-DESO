"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import { BOTON_CANCELAR, BOTON_PRINCIPAL } from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";
import {
  CuestionarioCerradoError,
  guardarBloque,
  iniciarCuestionario,
  obtenerCuestionarioActual,
  recuperarBloque,
} from "@/services/cuestionarioService";
import type {
  BloqueCuestionario,
  CuestionarioActual,
  MotivoCierre,
} from "@/types/cuestionario";

type Pantalla =
  | { tipo: "cargando" }
  | { tipo: "instrucciones" }
  | { tipo: "bloque"; bloque: BloqueCuestionario }
  | { tipo: "cerrado"; motivo: MotivoCierre }
  | { tipo: "completado" };

const MENSAJES_CIERRE: Record<MotivoCierre, { titulo: string; detalle: string }> = {
  SIN_CONTESTAR: {
    titulo: "Se ha superado el tiempo máximo para poder responder el cuestionario.",
    detalle: 'El cuestionario quedará registrado como "Sin Contestar".',
  },
  INCOMPLETO: {
    titulo: "Se ha superado el tiempo máximo para poder responder el cuestionario.",
    detalle: 'El cuestionario quedará registrado como "Incompleto".',
  },
  ACCESOS_SUPERADOS: {
    titulo: "Se ha superado la cantidad máxima de accesos permitidos.",
    detalle: 'El cuestionario quedará registrado como "Incompleto".',
  },
};

function MarcoPantalla({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  children: ReactNode;
}) {
  return (
    <section className="mx-auto w-full max-w-xl">
      <header className="mb-7 border-b-2 border-slate-900/80 pb-4">
        <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
          Portal del Candidato
        </p>
        <h1 className="mt-0.5 text-xl font-extrabold tracking-tight text-slate-900">
          Cuestionario – {titulo}
        </h1>
        {subtitulo && <p className="mt-1 text-xs text-slate-500">{subtitulo}</p>}
      </header>
      <div>{children}</div>
    </section>
  );
}

export default function CompletarCuestionarioPage() {
  return (
    <AuthGuard rolRequerido="CANDIDATO">
      <CompletarCuestionarioContenido />
    </AuthGuard>
  );
}

function CompletarCuestionarioContenido() {
  const router = useRouter();

  const [cuestionario, setCuestionario] = useState<CuestionarioActual | null>(null);
  const [pantalla, setPantalla] = useState<Pantalla>({ tipo: "cargando" });
  const [respuestas, setRespuestas] = useState<Record<number, number>>({});
  const [faltanResponder, setFaltanResponder] = useState(false);
  const [procesando, setProcesando] = useState(false);
  const [confirmarSalida, setConfirmarSalida] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const inicializado = useRef(false);

  const volverAlMenu = () => router.push("/");

  const mostrarError = (err: unknown, porDefecto: string) =>
    setError(err instanceof Error ? err.message : porDefecto);

  const cerrarCuestionario = (motivo: MotivoCierre) => {
    setPantalla({ tipo: "cerrado", motivo });
    emitirAlertaSonora();
  };

  const cargarBloque = async (nroBloque: number) => {
    const bloque = await recuperarBloque(nroBloque);
    setRespuestas({});
    setFaltanResponder(false);
    setPantalla({ tipo: "bloque", bloque });
    window.scrollTo({ top: 0 });
  };

  const comenzar = async () => {
    setProcesando(true);
    try {
      const nroBloque = await iniciarCuestionario();
      await cargarBloque(nroBloque);
    } catch (err) {
      if (err instanceof CuestionarioCerradoError) {
        cerrarCuestionario(err.motivo);
      } else {
        mostrarError(err, "No se pudo iniciar el cuestionario.");
      }
    } finally {
      setProcesando(false);
    }
  };

  useEffect(() => {
    if (inicializado.current) return;
    inicializado.current = true;

    (async () => {
      try {
        const actual = await obtenerCuestionarioActual();
        setCuestionario(actual);

        switch (actual.estado) {
          case "ACTIVO":
            setPantalla({ tipo: "instrucciones" });
            break;
          case "EN_PROCESO":
            await comenzar();
            break;
          case "COMPLETO":
            setPantalla({ tipo: "completado" });
            break;
          case "INCOMPLETO":
          case "SIN_CONTESTAR":
            cerrarCuestionario(actual.estado);
            break;
        }
      } catch (err) {
        mostrarError(err, "No se pudo recuperar el cuestionario.");
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const avanzar = async (e?: FormEvent<HTMLFormElement>) => {
    e?.preventDefault();
    if (!cuestionario || pantalla.tipo !== "bloque" || procesando) return;
    const { bloque } = pantalla;

    const sinResponder = bloque.preguntas.filter(
      (p) => respuestas[p.idPregCuest] === undefined,
    );
    if (sinResponder.length > 0) {
      setFaltanResponder(true);
      emitirAlertaSonora();
      const reduceMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      document.getElementById(`pregunta-${sinResponder[0].idPregCuest}`)?.scrollIntoView({
        behavior: reduceMovimiento ? "auto" : "smooth",
        block: "center",
      });
      return;
    }

    setProcesando(true);
    try {
      const resultado = await guardarBloque(
        bloque.nroBloque,
        bloque.preguntas.map((p) => ({
          idPregCuest: p.idPregCuest,
          idOpcionPregunta: respuestas[p.idPregCuest],
        })),
      );

      if (resultado.estado === "COMPLETO") {
        setPantalla({ tipo: "completado" });
      } else if (resultado.siguienteBloque !== undefined) {
        await cargarBloque(resultado.siguienteBloque);
      } else {
        throw new Error("El servidor no informó el siguiente bloque.");
      }
    } catch (err) {
      if (err instanceof CuestionarioCerradoError) {
        cerrarCuestionario(err.motivo);
      } else {
        mostrarError(err, "No se pudo guardar el bloque.");
      }
    } finally {
      setProcesando(false);
    }
  };

  const responder = (idPregCuest: number, idOpcionPregunta: number) =>
    setRespuestas((prev) => ({ ...prev, [idPregCuest]: idOpcionPregunta }));

  const renderInstrucciones = () => (
    <MarcoPantalla
      titulo="Instrucciones"
      subtitulo={
        cuestionario?.nombreCandidato
          ? `${cuestionario.nombreCandidato} · Lea atentamente las pautas antes de iniciar su cuestionario`
          : "Lea atentamente las pautas antes de iniciar su cuestionario"
      }
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-300 bg-slate-200/80 px-5 py-3.5 text-center text-xs font-bold uppercase tracking-wide text-slate-800">
          Bienvenido al sistema de evaluación. Por favor, lea atentamente las siguientes
          instrucciones antes de comenzar:
        </div>

        <div className="max-h-96 overflow-y-auto whitespace-pre-line rounded-xl border border-slate-300 bg-slate-100/90 px-5 py-4 text-sm leading-relaxed text-slate-800 shadow-inner">
          {cuestionario?.instrucciones}
        </div>

        <div className="flex justify-center gap-6 pt-2">
          <button
            type="button"
            onClick={volverAlMenu}
            disabled={procesando}
            className={BOTON_CANCELAR}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void comenzar()}
            disabled={procesando}
            className={BOTON_PRINCIPAL}
          >
            {procesando ? "Preparando…" : "Aceptar"}
          </button>
        </div>
      </div>
    </MarcoPantalla>
  );

  const renderBloque = (bloque: BloqueCuestionario) => {
    const esUltimo = bloque.nroBloque >= bloque.totalBloques;
    const avance = Math.round((bloque.nroBloque / Math.max(bloque.totalBloques, 1)) * 100);
    const respondidas = bloque.preguntas.filter(
      (p) => respuestas[p.idPregCuest] !== undefined,
    ).length;

    return (
      <MarcoPantalla
        titulo="Preguntas"
        subtitulo={`Bloque ${bloque.nroBloque} de ${bloque.totalBloques} · ${respondidas} de ${bloque.preguntas.length} respondidas`}
      >
        <form onSubmit={(e) => void avanzar(e)} className="space-y-7" noValidate>
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs font-semibold text-amber-900">
            Una vez que avance no podrá modificar las respuestas de este bloque.
          </p>

          {bloque.preguntas.map((p) => {
            const marcada = respuestas[p.idPregCuest];
            const faltaResponder = faltanResponder && marcada === undefined;
            return (
              <div
                key={p.idPregCuest}
                id={`pregunta-${p.idPregCuest}`}
                role="radiogroup"
                aria-labelledby={`enunciado-${p.idPregCuest}`}
                className={`space-y-2.5 rounded-2xl border p-4 transition-colors ${
                  faltaResponder
                    ? "border-red-300 bg-red-50/40"
                    : "border-slate-200/80 bg-slate-50/50"
                }`}
              >
                <div className="space-y-1 text-center">
                  <p
                    id={`enunciado-${p.idPregCuest}`}
                    className="text-sm font-bold leading-snug text-slate-900"
                  >
                    {p.nroOrden}. {p.textoPregunta}
                  </p>
                  {p.descripcion && <p className="text-xs text-slate-500">{p.descripcion}</p>}
                </div>

                {faltaResponder && (
                  <p
                    role="alert"
                    className="flex items-center justify-center gap-1.5 text-xs font-semibold text-red-600"
                  >
                    <span aria-hidden>⚠</span> Pregunta sin responder
                  </p>
                )}

                <div className="space-y-2 pt-1">
                  {[...p.opciones]
                    .sort((a, b) => a.orden - b.orden)
                    .map((o) => {
                      const seleccionada = marcada === o.idOpcionPregunta;
                      return (
                        <label
                          key={o.idOpcionPregunta}
                          className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                            seleccionada
                              ? "bg-blue-100 text-blue-900 ring-1 ring-inset ring-blue-300"
                              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                          } has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-blue-400`}
                        >
                          <span className="leading-snug">{o.descripcion}</span>
                          <input
                            type="radio"
                            name={`pregunta-${p.idPregCuest}`}
                            value={o.idOpcionPregunta}
                            checked={seleccionada}
                            onChange={() => responder(p.idPregCuest, o.idOpcionPregunta)}
                            disabled={procesando}
                            className="h-4 w-4 shrink-0 cursor-pointer accent-blue-600"
                          />
                        </label>
                      );
                    })}
                </div>
              </div>
            );
          })}

          {/* Barra de progreso */}
          <div className="space-y-2 pt-1">
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={avance}
              aria-label="Avance del cuestionario"
              className="mx-auto h-4 w-4/5 overflow-hidden rounded-lg border border-slate-400 bg-white p-0.5 shadow-inner"
            >
              <div
                className="h-full rounded-md bg-blue-400 transition-all duration-300"
                style={{ width: `${avance}%` }}
              />
            </div>
            <p className="text-center text-xs font-medium text-slate-500">
              Bloque {bloque.nroBloque} de {bloque.totalBloques} ({avance}%)
            </p>
          </div>

          <div className="flex justify-center gap-6 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setConfirmarSalida(true)}
              disabled={procesando}
              className={BOTON_CANCELAR}
            >
              Cancelar
            </button>
            <button type="submit" disabled={procesando} className={BOTON_PRINCIPAL}>
              {procesando ? "Guardando…" : esUltimo ? "Finalizar" : "Siguiente"}
            </button>
          </div>
        </form>
      </MarcoPantalla>
    );
  };

  const renderMensaje = (
    tituloPantalla: string,
    tituloMensaje: string,
    detalle: string,
    exito: boolean,
  ) => (
    <MarcoPantalla titulo={tituloPantalla}>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <div
          className={`mx-auto inline-block rounded-xl border px-5 py-3 text-sm font-bold ${
            exito
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {tituloMensaje}
        </div>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-slate-600">{detalle}</p>
        <div className="mt-6 flex justify-center">
          <button type="button" onClick={volverAlMenu} className={BOTON_PRINCIPAL}>
            Aceptar
          </button>
        </div>
      </div>
    </MarcoPantalla>
  );

  const renderContenido = () => {
    switch (pantalla.tipo) {
      case "cargando":
        return (
          <MarcoPantalla titulo="Acceso" subtitulo="Verificando estado del cuestionario asignado">
            <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center text-sm text-slate-500 shadow-sm">
              Cargando cuestionario…
            </div>
          </MarcoPantalla>
        );
      case "instrucciones":
        return renderInstrucciones();
      case "bloque":
        return renderBloque(pantalla.bloque);
      case "cerrado": {
        const m = MENSAJES_CIERRE[pantalla.motivo];
        return renderMensaje("Tiempo Terminado", m.titulo, m.detalle, false);
      }
      case "completado":
        return renderMensaje(
          "Finalizado",
          "El cuestionario ha sido completado con éxito.",
          'Los resultados han sido guardados y el estado del cuestionario cambió a "Completo".',
          true,
        );
    }
  };

  return (
    <>
      {renderContenido()}

      {confirmarSalida && pantalla.tipo === "bloque" && (
        <DialogoMensaje
          tipo="advertencia"
          titulo="Salir del cuestionario"
          texto="Las respuestas de este bloque no se guardarán. Podrá continuar más tarde desde este bloque siempre que se encuentre dentro del plazo de validez. ¿Desea salir?"
          textoCancelar="Continuar aquí"
          textoAceptar="Salir"
          onCancelar={() => setConfirmarSalida(false)}
          onAceptar={volverAlMenu}
        />
      )}

      {error && (
        <DialogoMensaje
          tipo="error"
          titulo="Error"
          texto={error}
          onAceptar={() => setError(null)}
        />
      )}
    </>
  );
}
