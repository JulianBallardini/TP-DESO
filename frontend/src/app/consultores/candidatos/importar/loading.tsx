export default function LoadingImportarCandidatos() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 animate-pulse">
      <div className="h-16 border-b-2 border-slate-200 pb-4">
        <div className="h-5 w-48 rounded bg-slate-200" />
        <div className="mt-2 h-3 w-72 rounded bg-slate-100" />
      </div>
      <div className="grid gap-8 lg:grid-cols-5">
        <div className="h-64 rounded-2xl border border-slate-200 bg-white lg:col-span-3" />
        <div className="h-64 rounded-2xl border border-slate-200 bg-white lg:col-span-2" />
      </div>
    </div>
  );
}
