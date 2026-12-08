import Link from "next/link";
import { BOTON_PRINCIPAL } from "@/components/ui/estilos";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl py-10">
      <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm">
        <header className="border-b border-slate-200 bg-slate-50/80 px-6 py-5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Página no encontrada
          </p>
          <h1 className="mt-1 text-xl font-extrabold tracking-tight text-slate-900">
            La dirección solicitada no existe
          </h1>
        </header>

        <div className="space-y-5 p-6">
          <p className="text-sm leading-relaxed text-slate-600">
            Verifique la dirección ingresada o regrese a la pantalla principal para continuar
            trabajando en el sistema.
          </p>

          <div className="flex items-center justify-end border-t border-slate-100 pt-4">
            <Link href="/" className={BOTON_PRINCIPAL}>
              <span>Ir a la pantalla principal</span>
              <span aria-hidden>&rarr;</span>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
