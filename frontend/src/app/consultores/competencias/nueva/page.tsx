"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import {
  BOTON_CANCELAR,
  BOTON_NEUTRO,
  BOTON_PRINCIPAL,
  campoConError,
} from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";
import { ApiError } from "@/lib/apiClient";
import {
  CompetenciaDuplicadaError,
  crearCompetencia,
  LIMITES_COMPETENCIA,
} from "@/services/competenciaService";
import type { CompetenciaDTO } from "@/types/competencia";

interface ErroresForm {
  codigo?: string;
  nombre?: string;
  descripcion?: string;
}

function Etiqueta({
  htmlFor,
  texto,
  requerido,
}: {
  htmlFor: string;
  texto: string;
  requerido?: boolean;
}) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-semibold text-slate-700">
      {texto} {requerido && <span className="text-red-500">(*)</span>}
    </label>
  );
}

function MensajeError({ texto }: { texto?: string }) {
  return texto ? <p className="mt-1.5 text-xs font-medium text-red-600">{texto}</p> : null;
}

export default function AltaCompetenciaPage() {
  return (
    <AuthGuard rolRequerido="CONSULTOR">
      <AltaCompetenciaContenido />
    </AuthGuard>
  );
}

function AltaCompetenciaContenido() {
  const router = useRouter();
  const codigoRef = useRef<HTMLInputElement>(null);

  const [codigo, setCodigo] = useState("");
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");

  const [errores, setErrores] = useState<ErroresForm>({});
  const [errorDialogo, setErrorDialogo] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [creada, setCreada] = useState<CompetenciaDTO | null>(null);

  function reiniciar() {
    setCodigo("");
    setNombre("");
    setDescripcion("");
    setErrores({});
    setErrorDialogo(null);
    setCreada(null);
    window.setTimeout(() => codigoRef.current?.focus(), 0);
  }

  async function guardar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (guardando) return;

    const c = codigo.trim().toUpperCase();
    const n = nombre.trim().toUpperCase();
    const d = descripcion.trim().toUpperCase();

    const nuevosErrores: ErroresForm = {};
    if (!c) {
      nuevosErrores.codigo = "Debe ingresar el código de la competencia.";
    } else if (c.length > LIMITES_COMPETENCIA.codigo) {
      nuevosErrores.codigo = `Máximo ${LIMITES_COMPETENCIA.codigo} caracteres.`;
    }

    if (!n) {
      nuevosErrores.nombre = "Debe ingresar el nombre de la competencia.";
    } else if (n.length > LIMITES_COMPETENCIA.nombre) {
      nuevosErrores.nombre = `Máximo ${LIMITES_COMPETENCIA.nombre} caracteres.`;
    }

    if (!d) {
      nuevosErrores.descripcion = "Debe ingresar la descripción de la competencia.";
    } else if (d.length > LIMITES_COMPETENCIA.descripcion) {
      nuevosErrores.descripcion = `Máximo ${LIMITES_COMPETENCIA.descripcion} caracteres.`;
    }

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      emitirAlertaSonora();
      return;
    }

    setGuardando(true);
    try {
      const resultado = await crearCompetencia({
        codigo: c,
        nombre: n,
        descripcion: d,
      });
      setCreada(resultado);
    } catch (err) {
      if (err instanceof CompetenciaDuplicadaError) {
        const campo = err.campo.toLowerCase();
        setErrores((prev) => ({
          ...prev,
          ...(campo === "codigo" || campo === "codigo y nombre" || campo === "ambos"
            ? { codigo: "Código ya registrado." }
            : {}),
          ...(campo === "nombre" || campo === "codigo y nombre" || campo === "ambos"
            ? { nombre: "Nombre ya registrado." }
            : {}),
        }));
        setErrorDialogo(err.message);
      } else {
        setErrorDialogo(
          err instanceof ApiError
            ? err.message
            : "No se pudo crear la competencia. Intente nuevamente.",
        );
      }
    } finally {
      setGuardando(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 border-b-2 border-slate-900/80 pb-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              Catálogo de Competencias
            </p>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Dar de Alta Competencia
            </h1>
            <p className="text-xs text-slate-500">
              Complete el código, nombre y descripción para registrar una nueva competencia.
            </p>
          </div>

          <Link href="/consultores/competencias" className={BOTON_NEUTRO}>
            <span>&larr;</span>
            <span>Volver a Competencias</span>
          </Link>
        </header>

        <form onSubmit={(e) => void guardar(e)} className="space-y-6" noValidate>
          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <Etiqueta htmlFor="comp-codigo" texto="Código" requerido />
              <input
                ref={codigoRef}
                id="comp-codigo"
                type="text"
                autoFocus
                maxLength={LIMITES_COMPETENCIA.codigo}
                placeholder="Ej: COMP_01"
                value={codigo}
                onChange={(e) => {
                  setCodigo(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, codigo: undefined }));
                }}
                className={`${campoConError(errores.codigo)} uppercase`}
              />
              <MensajeError texto={errores.codigo} />
            </div>

            <div>
              <Etiqueta htmlFor="comp-nombre" texto="Nombre" requerido />
              <input
                id="comp-nombre"
                type="text"
                maxLength={LIMITES_COMPETENCIA.nombre}
                placeholder="Ej: TRABAJO EN EQUIPO"
                value={nombre}
                onChange={(e) => {
                  setNombre(e.target.value.toUpperCase());
                  setErrores((prev) => ({ ...prev, nombre: undefined }));
                }}
                className={`${campoConError(errores.nombre)} uppercase`}
              />
              <MensajeError texto={errores.nombre} />
            </div>
          </div>

          <div>
            <Etiqueta htmlFor="comp-descripcion" texto="Descripción" requerido />
            <textarea
              id="comp-descripcion"
              maxLength={LIMITES_COMPETENCIA.descripcion}
              placeholder="Escriba una descripción para la competencia..."
              value={descripcion}
              onChange={(e) => {
                setDescripcion(e.target.value.toUpperCase());
                setErrores((prev) => ({ ...prev, descripcion: undefined }));
              }}
              className={`${campoConError(errores.descripcion)} h-28 uppercase`}
            />
            <MensajeError texto={errores.descripcion} />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              className={BOTON_CANCELAR}
              onClick={() => router.push("/consultores/competencias")}
            >
              Cancelar
            </button>
            <button type="submit" className={BOTON_PRINCIPAL} disabled={guardando}>
              {guardando ? "Guardando..." : "Aceptar"}
            </button>
          </div>
        </form>
      </section>

      {errorDialogo && (
        <DialogoMensaje
          tipo="error"
          titulo="Error"
          texto={errorDialogo}
          onAceptar={() => setErrorDialogo(null)}
        />
      )}

      {creada && (
        <DialogoMensaje
          tipo="exito"
          titulo="Aceptado"
          texto={`La competencia ${creada.nombre} se ha creado correctamente, ¿Desea cargar otra?`}
          textoCancelar="No"
          textoAceptar="Sí"
          onCancelar={() => router.push("/consultores/competencias")}
          onAceptar={reiniciar}
        />
      )}
    </div>
  );
}
