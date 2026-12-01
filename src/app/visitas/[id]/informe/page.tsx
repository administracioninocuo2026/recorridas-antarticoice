import { PrintButton } from "@/components/print-button";
import { EMPRESA, labelAgua, labelEstado, labelSeveridad, SEVERIDADES } from "@/lib/empresa";
import { formatCuando, formatFecha, plazoVencido } from "@/lib/format";
import {
  listarAbiertos,
  listarConformidades,
  listarDesvios,
  obtenerVisita,
  sectoresDeVisita,
  listarSectores,
} from "@/lib/queries";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function InformePage({ params }: { params: Promise<{ id: string }> }) {
  const { id: raw } = await params;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const visita = await obtenerVisita(id);
  if (!visita) notFound();

  const [conformidades, desvios, abiertosPrevios, sectores, elegidos] = await Promise.all([
    listarConformidades(id),
    listarDesvios(id),
    listarAbiertos(id),
    listarSectores(),
    sectoresDeVisita(id),
  ]);
  const elegidosSet = new Set(elegidos);
  const nombresSectores = sectores.filter((sector) => elegidosSet.has(sector.id)).map((sector) => sector.nombre);
  const conteo = Object.fromEntries(SEVERIDADES.map((item) => [item.id, 0])) as Record<string, number>;
  for (const desvio of desvios) conteo[desvio.severidad] = (conteo[desvio.severidad] ?? 0) + 1;
  const abiertosAqui = desvios.filter((desvio) => desvio.estado !== "cerrado").length;

  const grupos = new Map<string, string[]>();
  for (const item of conformidades) {
    const lista = grupos.get(item.sector) ?? [];
    lista.push(item.descripcion);
    grupos.set(item.sector, lista);
  }

  const notas = [
    visita.agua_fq || visita.agua_micro
      ? { titulo: "Análisis de agua", texto: `Fisicoquímico: ${labelAgua(visita.agua_fq)}. Microbiológico: ${labelAgua(visita.agua_micro)}.` }
      : null,
    visita.nota_plagas ? { titulo: "Control de plagas", texto: visita.nota_plagas } : null,
    visita.nota_carnets ? { titulo: "Carnets de manipulador", texto: visita.nota_carnets } : null,
    visita.nota_documentacion ? { titulo: "Documentación", texto: visita.nota_documentacion } : null,
    visita.nota_temperatura ? { titulo: "Temperaturas y equipos de frío", texto: visita.nota_temperatura } : null,
    visita.nota_registros ? { titulo: "Registros de producción y saneamiento", texto: visita.nota_registros } : null,
    visita.nota_frutas ? { titulo: "Frutas congeladas", texto: visita.nota_frutas } : null,
    visita.observaciones_generales ? { titulo: "Observaciones generales", texto: visita.observaciones_generales } : null,
  ].filter((nota): nota is { titulo: string; texto: string } => nota !== null);

  return (
    <main className="wrap">
      <div className="desk no-print">
        <div>
          <Link href={`/visitas/${id}`}>Volver a la recorrida</Link>
          <p className="hint">En el diálogo de impresión, elegí «Guardar como PDF» si no querés imprimir.</p>
        </div>
        <PrintButton />
      </div>
      <div className="sheet-stage">
        <article className="informe">
          <header className="inf-head">
            <div>
              <img className="informe-logo" src="/inocuo-logo-claro.png" alt="INOCUO, Consultora de Alimentos" />
              <p className="inf-kicker">{EMPRESA.razonSocial}</p>
              <p className="inf-place">{EMPRESA.planta} · {EMPRESA.producto}</p>
              <p className="inf-place">{EMPRESA.domicilio}</p>
              <h1>Informe de visita</h1>
            </div>
            <dl className="inf-meta">
              <div><dt>Documento</dt><dd>{visita.codigo}</dd></div>
              <div><dt>Fecha</dt><dd>{formatFecha(visita.fecha)}</dd></div>
              <div><dt>Hora</dt><dd>{visita.hora || "—"}</dd></div>
              <div><dt>Cierre</dt><dd>{visita.estado === "cerrada" ? "Cerrada" : "En curso"}</dd></div>
            </dl>
          </header>

          <section className="inf-people">
            <div><span>Recorrió</span><strong>{visita.auditor}</strong></div>
            <div><span>Atendió la planta</span><strong>{visita.responsable_planta || "—"}</strong></div>
          </section>
          <p className="proceso">{EMPRESA.proceso} Equipos: {EMPRESA.equipos.join(", ")}.</p>

          <p>{visita.resumen || "Sin resumen de la visita."}</p>

          <ul className="conteo">
            <li><strong>{conformidades.length}</strong><span>En orden</span></li>
            {SEVERIDADES.map((item) => (
              <li key={item.id} className={`c-${item.id}`}>
                <strong>{conteo[item.id] ?? 0}</strong>
                <span>{item.label}</span>
              </li>
            ))}
            <li><strong>{abiertosAqui}</strong><span>Abiertos de esta visita</span></li>
          </ul>

          <h2>Sectores recorridos</h2>
          {nombresSectores.length === 0 ? <p>No se marcaron sectores.</p> : (
            <div className="chips">
              {nombresSectores.map((nombre) => <span className="chip" key={nombre}>{nombre}</span>)}
            </div>
          )}

          <h2>En orden</h2>
          {grupos.size === 0 ? <p>No se registraron puntos en orden.</p> : [...grupos.entries()].map(([sector, textos]) => (
            <div className="ok-group" key={sector}>
              <h3>{sector}</h3>
              <ul>{textos.map((texto, index) => <li key={`${sector}-${index}`}>{texto}</li>)}</ul>
            </div>
          ))}

          <h2>Desvíos</h2>
          {desvios.length === 0 ? <p>No se registraron desvíos.</p> : desvios.map((desvio, index) => (
            <section className={`ficha sev-${desvio.severidad}`} id={`desvio-${desvio.id}`} key={desvio.id}>
              <div className="ficha-top">
                <strong>{index + 1}</strong>
                <span className={`pill sev-${desvio.severidad}`}>{labelSeveridad(desvio.severidad)}</span>
                <span className={`pill est-${desvio.estado}`}>{labelEstado(desvio.estado)}</span>
              </div>
              <h3>{desvio.sector}</h3>
              <p>{desvio.observacion}</p>
              {desvio.foto_data ? <img src={desvio.foto_data} alt={`Foto del desvío en ${desvio.sector}`} /> : null}
              <div className="plan">
                <div><span>Responsable</span><strong>{desvio.responsable || "Sin asignar"}</strong></div>
                <div>
                  <span>Plazo</span>
                  <strong className={plazoVencido(desvio.plazo, desvio.estado) ? "vencido" : undefined}>
                    {formatFecha(desvio.plazo) || "Sin plazo"}
                    {plazoVencido(desvio.plazo, desvio.estado) ? " · vencido" : ""}
                  </strong>
                </div>
                <div><span>Estado del plan</span><strong>{labelEstado(desvio.estado)}</strong></div>
              </div>
            </section>
          ))}

          <h2>Sigue abierto de visitas anteriores</h2>
          {abiertosPrevios.length === 0 ? <p>No quedan desvíos abiertos de recorridas anteriores.</p> : (
            <table className="arrastre">
              <thead>
                <tr>
                  <th>Visita</th>
                  <th>Sector</th>
                  <th>Observación</th>
                  <th>Severidad</th>
                  <th>Plan</th>
                </tr>
              </thead>
              <tbody>
                {abiertosPrevios.map((item) => (
                  <tr key={item.id}>
                    <td>{item.codigo}<br />{formatFecha(item.fecha)}</td>
                    <td>{item.sector}</td>
                    <td>{item.observacion}{item.tiene_foto ? " · con foto" : ""}</td>
                    <td>{labelSeveridad(item.severidad)}</td>
                    <td>
                      {labelEstado(item.estado)}
                      {item.responsable ? ` · ${item.responsable}` : ""}
                      {item.plazo ? ` · ${formatFecha(item.plazo)}` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {notas.length > 0 ? (
            <>
              <h2>Notas de la visita</h2>
              <div className="notas">
                {notas.map((nota) => (
                  <div className="nota-box" key={nota.titulo}>
                    <h3>{nota.titulo}</h3>
                    <p>{nota.texto}</p>
                  </div>
                ))}
              </div>
            </>
          ) : null}

          <h2>Cierre</h2>
          {visita.estado === "cerrada" ? (
            <p>Visita cerrada{visita.cerrado_en ? ` el ${formatCuando(visita.cerrado_en)}` : ""}.</p>
          ) : (
            <p>La visita sigue en curso. Las firmas de abajo quedan pendientes hasta el cierre.</p>
          )}
          <div className="firmas">
            <figure>
              {visita.firma_auditor ? <img src={visita.firma_auditor} alt="Firma de quien recorrió" /> : <div className="linea" />}
              <figcaption>
                <span>Recorrió</span>
                <strong>{visita.cierre_auditor || visita.auditor}</strong>
              </figcaption>
            </figure>
            <figure>
              {visita.firma_planta ? <img src={visita.firma_planta} alt="Firma de quien atendió la planta" /> : <div className="linea" />}
              <figcaption>
                <span>Atendió la planta</span>
                <strong>{visita.cierre_planta || visita.responsable_planta || "—"}</strong>
              </figcaption>
            </figure>
          </div>
          <p className="inf-foot">
            INOCUO, Consultora de Alimentos · {EMPRESA.razonSocial} · {EMPRESA.domicilio} · {visita.codigo}. Informe de recorrida interna. No es una planilla de puntaje ni un check list de preauditoría.
          </p>
        </article>
      </div>
    </main>
  );
}
