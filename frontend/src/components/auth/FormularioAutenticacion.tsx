"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { DialogoMensaje, type TipoDialogo } from "@/components/ui/DialogoMensaje";
import { BOTON_CANCELAR, BOTON_PRINCIPAL, CAMPO } from "@/components/ui/estilos";
import { ApiError } from "@/lib/apiClient";
import { cerrarSesion, loginCandidato, loginConsultor } from "@/services/authService";
import type { TipoDocumento } from "@/types/auth";

const TIPOS_DOCUMENTO: TipoDocumento[] = ["DNI", "LE", "LC", "PP"];

type ModoAcceso = "CONSULTOR" | "CANDIDATO";

interface FormularioAutenticacionProps {
  onLoginConsultorExitoso?: () => void;
}

export function FormularioAutenticacion({ onLoginConsultorExitoso }: FormularioAutenticacionProps) {
  const router = useRouter();
  const [modoAcceso, setModoAcceso] = useState<ModoAcceso>("CONSULTOR");

  const [usuario, setUsuario] = useState("");
  const [contrasena, setContrasena] = useState("");

  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumento>("DNI");
  const [nroDocumento, setNroDocumento] = useState("");
  const [clave, setClave] = useState("");

  const [cargando, setCargando] = useState(false);
  const [dialogo, setDialogo] = useState<{
    tipo: TipoDialogo;
    titulo?: string;
    texto: string;
    alAceptar?: () => void;
  } | null>(null);

  function blanquearCamposConsultor() {
    setUsuario("");
    setContrasena("");
  }

  function blanquearCamposCandidato() {
    setTipoDocumento("DNI");
    setNroDocumento("");
    setClave("");
  }

  function cambiarModoAcceso(nuevoModo: ModoAcceso) {
    setModoAcceso(nuevoModo);
    blanquearCamposConsultor();
    blanquearCamposCandidato();
  }

  async function handleSalir() {
    blanquearCamposConsultor();
    blanquearCamposCandidato();
    await cerrarSesion();
    router.push("/");
  }

  async function handleLoginConsultor(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (cargando) return;

    const usuarioNormalizado = usuario.trim().toUpperCase();
    if (!usuarioNormalizado || !contrasena) {
      setDialogo({
        tipo: "error",
        texto: "El usuario o la contraseña no son válidos",
        alAceptar: blanquearCamposConsultor,
      });
      return;
    }

    setCargando(true);
    try {
      await loginConsultor({ usuario: usuarioNormalizado, contrasena });
      if (onLoginConsultorExitoso) {
        onLoginConsultorExitoso();
      } else {
        router.push("/");
      }
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.";
      setDialogo({
        tipo: "error",
        texto: msg,
        alAceptar: blanquearCamposConsultor,
      });
    } finally {
      setCargando(false);
    }
  }

  async function handleLoginCandidato(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (cargando) return;

    if (!nroDocumento.trim() || !clave.trim()) {
      setDialogo({
        tipo: "error",
        texto: "Los datos ingresados no son válidos o no existe un cuestionario para el Candidato",
        alAceptar: blanquearCamposCandidato,
      });
      return;
    }

    setCargando(true);
    try {
      await loginCandidato({
        tipoDocumento,
        nroDocumento: nroDocumento.trim(),
        clave: clave.trim(),
      });
      router.push("/cuestionario");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "No se pudo conectar con el servidor. Verifique que el backend esté en ejecución.";
      setDialogo({
        tipo: "error",
        texto: msg,
        alAceptar: blanquearCamposCandidato,
      });
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl py-4">
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-lg">
        <header className="border-b border-slate-200 bg-slate-50/80 px-6 py-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Ingreso al Sistema
          </p>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
            Autenticar Usuario
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Seleccione el tipo de acceso e ingrese sus credenciales para trabajar en el sistema.
          </p>
        </header>

        <div className="space-y-6 p-6">
          <fieldset className="space-y-2">
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Tipo de acceso
            </legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => cambiarModoAcceso("CONSULTOR")}
                aria-pressed={modoAcceso === "CONSULTOR"}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  modoAcceso === "CONSULTOR"
                    ? "border-blue-600 bg-blue-50 text-blue-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>Ingresar como usuario consultor</span>
              </button>

              <button
                type="button"
                onClick={() => cambiarModoAcceso("CANDIDATO")}
                aria-pressed={modoAcceso === "CANDIDATO"}
                className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  modoAcceso === "CANDIDATO"
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span>Realizar cuestionario</span>
              </button>
            </div>
          </fieldset>

          {modoAcceso === "CONSULTOR" ? (
            <form onSubmit={handleLoginConsultor} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-usuario" className="block text-sm font-semibold text-slate-700">
                  Nombre de usuario
                </label>
                <input
                  id="login-usuario"
                  type="text"
                  maxLength={15}
                  autoComplete="username"
                  placeholder="Ej: ADMIN"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value.toUpperCase())}
                  className={`${CAMPO} uppercase`}
                />
                <p className="text-[11px] text-slate-400">
                  Máximo 15 caracteres (se ingresa siempre en mayúsculas).
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-password" className="block text-sm font-semibold text-slate-700">
                  Contraseña
                </label>
                <input
                  id="login-password"
                  type="password"
                  maxLength={20}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  className={CAMPO}
                />
                <p className="text-[11px] text-slate-400">Máximo 20 caracteres.</p>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => void handleSalir()} className={BOTON_CANCELAR}>
                  Salir
                </button>
                <button type="submit" disabled={cargando} className={BOTON_PRINCIPAL}>
                  {cargando ? "Validando..." : "Ingresar"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLoginCandidato} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="login-tipo-doc" className="block text-sm font-semibold text-slate-700">
                    Tipo documento
                  </label>
                  <select
                    id="login-tipo-doc"
                    value={tipoDocumento}
                    onChange={(e) => setTipoDocumento(e.target.value as TipoDocumento)}
                    className={CAMPO}
                  >
                    {TIPOS_DOCUMENTO.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <label htmlFor="login-nro-doc" className="block text-sm font-semibold text-slate-700">
                    Número de documento
                  </label>
                  <input
                    id="login-nro-doc"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="Ej: 30111222"
                    value={nroDocumento}
                    onChange={(e) => setNroDocumento(e.target.value)}
                    className={CAMPO}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="login-clave" className="block text-sm font-semibold text-slate-700">
                  Clave
                </label>
                <input
                  id="login-clave"
                  type="password"
                  maxLength={8}
                  autoComplete="off"
                  placeholder="••••••••"
                  value={clave}
                  onChange={(e) => setClave(e.target.value)}
                  className={CAMPO}
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button type="button" onClick={() => void handleSalir()} className={BOTON_CANCELAR}>
                  Salir
                </button>
                <button type="submit" disabled={cargando} className={BOTON_PRINCIPAL}>
                  {cargando ? "Verificando..." : "Ingresar"}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {dialogo && (
        <DialogoMensaje
          tipo={dialogo.tipo}
          titulo={dialogo.titulo}
          texto={dialogo.texto}
          onAceptar={() => {
            const cb = dialogo.alAceptar;
            setDialogo(null);
            cb?.();
          }}
        />
      )}
    </div>
  );
}
