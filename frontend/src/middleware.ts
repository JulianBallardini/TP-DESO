import { NextResponse, type NextRequest } from "next/server";

const COOKIE_ROL = "ch_rol";

const RUTAS_CONSULTOR = new Set([
  "/consultores/candidatos/importar",
  "/consultores/puestos",
  "/consultores/puestos/nuevo",
  "/consultores/competencias",
  "/consultores/competencias/nueva",
  "/consultores/opciones-respuesta",
  "/consultores/opciones-respuesta/nueva",
  "/consultores/preguntas",
  "/consultores/preguntas/nueva",
  "/consultores/evaluar-candidatos",
  "/consultores/orden-merito",
]);

const RUTAS_CANDIDATO = new Set(["/cuestionario"]);

function normalizarRuta(pathname: string): string {
  return pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
}

function respuestaNoAutorizado(request: NextRequest, requerido: "CONSULTOR" | "CANDIDATO") {
  const url = new URL("/no-autorizado", request.url);
  url.searchParams.set("requerido", requerido);
  const headers = new Headers(request.headers);
  headers.set("x-ch-no-autorizado", "1");
  return NextResponse.rewrite(url, {
    status: 401,
    request: { headers },
  });
}

export function middleware(request: NextRequest) {
  const ruta = normalizarRuta(request.nextUrl.pathname);

  // Evita que la ruta interna de error 401 sea accesible directamente como 200.
  if (ruta === "/no-autorizado" && request.headers.get("x-ch-no-autorizado") !== "1") {
    return NextResponse.rewrite(new URL("/__404__", request.url));
  }

  const rol = request.cookies.get(COOKIE_ROL)?.value;

  if (RUTAS_CONSULTOR.has(ruta)) {
    if (rol !== "CONSULTOR") {
      return respuestaNoAutorizado(request, "CONSULTOR");
    }
    return NextResponse.next();
  }

  if (RUTAS_CANDIDATO.has(ruta)) {
    if (rol !== "CANDIDATO") {
      return respuestaNoAutorizado(request, "CANDIDATO");
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
