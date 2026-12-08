import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NavPrincipal } from "@/components/layout/NavPrincipal";
import "./globals.css";

export const metadata: Metadata = {
  title: "Capit@l Humano | Gestión de Evaluaciones",
  description:
    "Plataforma de Capit@l Humano para gestionar la evaluación de candidatos a puestos vacantes.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@200..800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
            <Link href="/" className="group">
              <span className="block text-xl font-extrabold tracking-tight text-slate-900">
                Capit<span className="text-blue-600">@</span>l Humano
              </span>
              <span className="block text-xs text-slate-500">
                Gestión de Evaluaciones de Perfiles
              </span>
            </Link>

            <Suspense fallback={null}>
              <NavPrincipal />
            </Suspense>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>

        <footer className="border-t border-slate-200/80 bg-white/60 py-4 text-center text-xs text-slate-500 print:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6">
            <span className="font-medium text-slate-600">
              Capit@l Humano · Sistema de Evaluación de Candidatos
            </span>
            <span>Consultoría y Selección de Personal</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
