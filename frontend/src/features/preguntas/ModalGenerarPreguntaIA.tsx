"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { DialogoMensaje } from "@/components/ui/DialogoMensaje";
import { BOTON_CANCELAR, BOTON_PRINCIPAL, campoConError } from "@/components/ui/estilos";
import { emitirAlertaSonora } from "@/lib/alertaSonora";
import { ApiError } from "@/lib/apiClient";
import { listarFactoresDeCompetencia } from "@/services/catalogoService";
import { generarPreguntaConIA } from "@/services/preguntaService";
import type { CompetenciaDTO } from "@/types/competencia";
import type { FactorDTO } from "@/types/factor";
import type { PreguntaDTO } from "@/types/pregunta";

const MENSAJE_ERROR_IA =
  "Ocurrió un error al comunicarse con el servicio de IA. Intente nuevamente más tarde";

interface Props {
  competencias: CompetenciaDTO[];
  codigoCompetenciaInicial: string;
  codigoFactorInicial: string;
  descripcionContexto?: string;
  idOpcionRespuestaPreferida?: number;
  onGenerada: (pregunta: PreguntaDTO) => void;
  onCancelar: () => void;
}

interface ErroresModalIA {
  competencia?: string;
  factor?: string;
}

export default function ModalGenerarPreguntaIA({
  competencias,
  codigoCompetenciaInicial,
  codigoFactorInicial,
  descripcionContexto,
  idOpcionRespuestaPreferida,
  onGenerada,
  onCancelar,
}: Props) {
  const [codigoCompetencia, setCodigoCompetencia] = useState(codigoCompetenciaInicial);
  const [codigoFactor, setCodigoFactor] = useState(codigoFactorInicial);
  const [factores, setFactores] = useState<FactorDTO[]>([]);
  const [cargandoFactores, setCargandoFactores] = useState(false);
  const [generando, setGenerando] = useState(false);
  const [errores, setErrores] = useState<ErroresModalIA>({});
  const [errorServicio, setErrorServicio] = useState<string | null>(null);
  const competenciaRef = useRef<HTMLSelectElement>(null);

  useEffect(() => {
    competenciaRef.current?.focus();
  }, []);

  useEffect(() => {
    let activo = true;
    if (!codigoCompetencia) {
      setFactores([]);
      setCodigoFactor("");
      return;
    }

    setCargandoFactores(true);
    listarFactoresDeCompetencia(codigoCompetencia)
      .then((lista) => {
        if (!activo) return;
        setFactores(lista);
        setCodigoFactor((prev) => (lista.some((f) => f.codigo === prev) ? prev : ""));
      })
      .catch(() => {
        if (!activo) return;
        setFactores([]);
        setCodigoFactor("");
      })
      .finally(() => {
        if (activo) setCargandoFactores(false);
      });

    return () => {
      activo = false;
    };
  }, [codigoCompetencia]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !generando && !errorServicio) {
        onCancelar();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [generando, errorServicio, onCancelar]);

  async function manejarSubmit(e: FormEvent) {
    e.preventDefault();

    const nuevosErrores: ErroresModalIA = {};
    if (!codigoCompetencia) nuevosErrores.competencia = "Debe seleccionar una competencia.";
    if (!codigoFactor) nuevosErrores.factor = "Debe seleccionar un factor.";

    if (Object.keys(nuevosErrores).length > 0) {
      setErrores(nuevosErrores);
      emitirAlertaSonora();
      return;
    }

    setErrores({});
    setGenerando(true);
    try {
      const desc = descripcionContexto?.trim();
      const generada = await generarPreguntaConIA({
        codigoCompetencia,
        codigoFactor,
        descripcion: desc ? desc : null,
        idOpcionRespuesta: idOpcionRespuestaPreferida ?? null,
      });
      onGenerada(generada);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) {
        setErrorServicio(err.message);
      } else {
        setErrorServicio(MENSAJE_ERROR_IA);
      }
    } finally {
      setGenerando(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs animate-dialogo-in"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-ia-titulo"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl"
      >
        <header className="border-b border-slate-200 bg-slate-50 px-6 py-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Asistente de Redacción (CU 33)
          </p>
          <h2 id="modal-ia-titulo" className="text-lg font-bold text-slate-900">
            Generar pregunta con IA
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Seleccione la competencia y el factor para generar una propuesta editable.
          </p>
        </header>

        <form onSubmit={(e) => void manejarSubmit(e)} className="space-y-5 px-6 py-5">
          <div>
            <label htmlFor="ia-competencia" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Competencia <span className="text-red-500">(*)</span>
            </label>
            <select
              ref={competenciaRef}
              id="ia-competencia"
              className={campoConError(errores.competencia)}
              value={codigoCompetencia}
              disabled={generando}
              onChange={(e) => {
                setCodigoCompetencia(e.target.value);
                setCodigoFactor("");
                setErrores((prev) => ({ ...prev, competencia: undefined, factor: undefined }));
              }}
            >
              <option value="">Seleccionar competencia</option>
              {competencias.map((c) => (
                <option key={c.codigo} value={c.codigo}>
                  {c.nombre}
                </option>
              ))}
            </select>
            {errores.competencia && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errores.competencia}</p>
            )}
          </div>

          <div>
            <label htmlFor="ia-factor" className="mb-1.5 block text-sm font-semibold text-slate-700">
              Factor <span className="text-red-500">(*)</span>
            </label>
            <select
              id="ia-factor"
              className={campoConError(errores.factor)}
              value={codigoFactor}
              disabled={!codigoCompetencia || cargandoFactores || generando}
              onChange={(e) => {
                setCodigoFactor(e.target.value);
                setErrores((prev) => ({ ...prev, factor: undefined }));
              }}
            >
              <option value="">
                {cargandoFactores ? "Cargando factores..." : "Seleccionar factor"}
              </option>
              {factores.map((f) => (
                <option key={f.codigo} value={f.codigo}>
                  {f.nombre}
                </option>
              ))}
            </select>
            {errores.factor && (
              <p className="mt-1.5 text-xs font-medium text-red-600">{errores.factor}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              className={BOTON_CANCELAR}
              onClick={onCancelar}
              disabled={generando}
            >
              Cancelar
            </button>
            <button type="submit" className={BOTON_PRINCIPAL} disabled={generando}>
              {generando ? "Generando..." : "Generar pregunta"}
            </button>
          </div>
        </form>
      </div>

      {errorServicio && (
        <DialogoMensaje
          tipo="error"
          titulo="Error"
          texto={errorServicio}
          onAceptar={() => setErrorServicio(null)}
        />
      )}
    </div>
  );
}
