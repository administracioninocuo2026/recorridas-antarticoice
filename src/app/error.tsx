"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="wrap">
      <h1>No se pudo cargar esta pantalla</h1>
      <p>Volvé a intentar. Si la app acaba de arrancar, la base local puede estar iniciando.</p>
      <button className="btn" type="button" onClick={() => reset()}>Reintentar</button>
    </main>
  );
}
