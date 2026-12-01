import { crearVisita } from "@/app/actions";
import { EMPRESA } from "@/lib/empresa";
import { formatFecha, hoy } from "@/lib/format";
import { listarVisitas } from "@/lib/queries";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const visitas = await listarVisitas();
  const error = (sp.error ?? "").slice(0, 300);

  return (
    <main className="wrap">
      <h1>Recorridas de planta</h1>
      <p className="lede">
        Registrá la visita, lo que está en orden y los desvíos con foto y plan de acción. El informe se imprime o se guarda en PDF desde el navegador.
      </p>
      {error ? <p className="banner" role="alert">{error}</p> : null}

      <div className="grid-2">
        <section className="card" style={{ padding: 16 }}>
          <h2>Nueva recorrida</h2>
          <form action={crearVisita}>
            <label>
              Fecha
              <input type="date" name="fecha" required defaultValue={hoy()} />
            </label>
            <label>
              Hora
              <input type="time" name="hora" />
            </label>
            <label>
              Quién recorre
              <input name="auditor" required maxLength={120} placeholder="Nombre del auditor" autoComplete="name" />
            </label>
            <label>
              Quién atiende la planta
              <input name="responsable_planta" maxLength={120} placeholder="Responsable en planta" />
            </label>
            <button className="btn" type="submit">Abrir recorrida</button>
          </form>
        </section>

        <div>
          <section className="plant-card">
            <p className="kicker">Planta</p>
            <p><strong>{EMPRESA.razonSocial}</strong> · {EMPRESA.producto}</p>
            <p>{EMPRESA.domicilio}</p>
            <p>{EMPRESA.proceso}</p>
            <p className="muted">Equipos: {EMPRESA.equipos.join("; ")}.</p>
            <p className="muted">Dirección técnica: {EMPRESA.direccionTecnica}. Gerente general: {EMPRESA.gerenteGeneral}. Contacto de la planilla: {EMPRESA.contacto}. Mail y teléfono no estaban cargados.</p>
          </section>
          <h2>Visitas</h2>
          {visitas.length === 0 ? (
            <p className="muted">Todavía no hay recorridas. La primera queda abierta para cargar sectores, hallazgos y el cierre.</p>
          ) : (
            <div className="visit-list">
              {visitas.map((visita) => (
                <article className="card visit-card" key={visita.id}>
                  <div>
                    <p className="codigo">{visita.codigo}</p>
                    <h2>{formatFecha(visita.fecha)}{visita.hora ? ` · ${visita.hora}` : ""} · {visita.auditor}</h2>
                    <p className="meta">{visita.sectores || "Sin sectores cargados"}</p>
                    <p className="meta">
                      {visita.en_orden} en orden · {visita.desvios} desvíos · {visita.abiertos} abiertos · {visita.estado === "cerrada" ? "Cerrada" : "En curso"}
                    </p>
                  </div>
                  <div className="card-actions">
                    <Link className="btn" href={`/visitas/${visita.id}`}>Abrir</Link>
                    <Link className="btn btn-ghost" href={`/visitas/${visita.id}/informe`}>Informe</Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
