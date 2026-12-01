import { actualizarSeguimiento } from "@/app/actions";
import { EstadoPlan, Severidad } from "@/components/pills";
import { ESTADOS_PLAN } from "@/lib/empresa";
import { asDateOnly, formatFecha, plazoVencido } from "@/lib/format";
import { listarSeguimiento } from "@/lib/queries";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function SeguimientoPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const sp = await searchParams;
  const abiertos = await listarSeguimiento();
  const error = (sp.error ?? "").slice(0, 300);

  return (
    <main className="wrap">
      <h1>Seguimiento</h1>
      <p className="lede">
        Desvíos que siguen abiertos o en curso, de cualquier visita. Desde acá se cambia el estado, el responsable y el plazo.
      </p>
      {error ? <p className="banner" role="alert">{error}</p> : null}
      {abiertos.length === 0 ? (
        <p>No hay desvíos abiertos.</p>
      ) : (
        <div className="follow">
          {abiertos.map((item) => (
            <article className="card" key={item.id}>
              <header className="ficha-top">
                <Severidad id={item.severidad} />
                <EstadoPlan id={item.estado} />
                <strong>{item.sector}</strong>
              </header>
              <p>{item.observacion}</p>
              <p className="meta">
                <Link href={`/visitas/${item.visita_id}`}>{item.codigo}</Link>
                {" · "}
                {formatFecha(item.fecha)} · {item.auditor}
                {item.tiene_foto ? " · con foto" : ""}
                {" · "}
                <Link href={`/visitas/${item.visita_id}/informe#desvio-${item.id}`}>Ver en el informe</Link>
              </p>
              {plazoVencido(item.plazo, item.estado) ? <p className="vencido">Plazo vencido</p> : null}
              <form className="seguimiento-form" action={actualizarSeguimiento}>
                <input type="hidden" name="id" value={item.id} />
                <label>
                  Responsable
                  <input name="responsable" maxLength={120} defaultValue={item.responsable} />
                </label>
                <label>
                  Plazo
                  <input type="date" name="plazo" defaultValue={asDateOnly(item.plazo)} />
                </label>
                <fieldset className="choices">
                  <legend>Estado</legend>
                  {ESTADOS_PLAN.map((estado) => (
                    <label key={estado.id}>
                      <input type="radio" name="estado" value={estado.id} defaultChecked={estado.id === item.estado} />
                      {estado.label}
                    </label>
                  ))}
                </fieldset>
                <button className="btn" type="submit">Guardar</button>
              </form>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
