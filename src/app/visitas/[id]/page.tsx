import {
  agregarConformidad,
  agregarDesvio,
  eliminarVisita,
  guardarCierre,
  guardarDatos,
  guardarNotas,
  guardarSectores,
  marcarEnOrden,
  quitarConformidad,
  quitarDesvio,
} from "@/app/actions";
import { PhotoField } from "@/components/photo-field";
import { EstadoPlan, Severidad } from "@/components/pills";
import { SignaturePad } from "@/components/signature-pad";
import { AGUA, EMPRESA, ESTADOS_PLAN, SEVERIDADES } from "@/lib/empresa";
import { asDateOnly, formatFecha, plazoVencido } from "@/lib/format";
import {
  contarAbiertos,
  itemsDeVisita,
  listarConformidades,
  listarDesvios,
  listarSectores,
  obtenerVisita,
  sectoresDeVisita,
  type ItemControl,
} from "@/lib/queries";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function VisitaPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; desvio?: string; eliminar?: string }>;
}) {
  const { id: raw } = await params;
  const sp = await searchParams;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const visita = await obtenerVisita(id);
  if (!visita) notFound();

  const [sectores, elegidos, items, conformidades, desvios, abiertos] = await Promise.all([
    listarSectores(),
    sectoresDeVisita(id),
    itemsDeVisita(id),
    listarConformidades(id),
    listarDesvios(id),
    contarAbiertos(),
  ]);
  const elegidosSet = new Set(elegidos);
  const marca = new Map<number, "ok" | "desvio">();
  for (const item of conformidades) {
    if (item.item_control_id) marca.set(item.item_control_id, "ok");
  }
  for (const item of desvios) {
    if (item.item_control_id) marca.set(item.item_control_id, "desvio");
  }
  const grupos = new Map<string, ItemControl[]>();
  for (const item of items) {
    const lista = grupos.get(item.sector) ?? [];
    lista.push(item);
    grupos.set(item.sector, lista);
  }
  const desvioId = Number(sp.desvio);
  const punto = items.find((item) => item.id === desvioId);
  const error = (sp.error ?? "").slice(0, 300);
  const sectoresOrdenados = [
    ...sectores.filter((sector) => elegidosSet.has(sector.id)),
    ...sectores.filter((sector) => !elegidosSet.has(sector.id)),
  ];

  return (
    <main className="wrap">
      <p className="codigo">{visita.codigo}</p>
      <h1>Recorrida del {formatFecha(visita.fecha)}</h1>
      <p className="lede">
        {visita.auditor}
        {visita.responsable_planta ? ` · atiende ${visita.responsable_planta}` : ""}
        {" · "}
        {visita.estado === "cerrada" ? "Cerrada" : "En curso"}
      </p>
      <div className="row-actions">
        <Link className="btn" href={`/visitas/${id}/informe`}>Informe para imprimir</Link>
        <Link className="btn btn-ghost" href="/seguimiento">Seguimiento ({abiertos})</Link>
      </div>
      {error ? <p className="banner" role="alert">{error}</p> : null}
      {abiertos > desvios.filter((item) => item.estado !== "cerrado").length ? (
        <p className="banner">Hay desvíos abiertos de otras visitas. Miralos en Seguimiento antes de cerrar.</p>
      ) : null}

      <section className="card section" id="datos" style={{ padding: 16 }}>
        <h2>Datos de la visita</h2>
        <form action={guardarDatos}>
          <input type="hidden" name="visita_id" value={id} />
          <label>
            Fecha
            <input type="date" name="fecha" required defaultValue={asDateOnly(visita.fecha)} />
          </label>
          <label>
            Hora
            <input type="time" name="hora" defaultValue={visita.hora} />
          </label>
          <label>
            Quién recorre
            <input name="auditor" required maxLength={120} defaultValue={visita.auditor} />
          </label>
          <label>
            Quién atiende la planta
            <input name="responsable_planta" maxLength={120} defaultValue={visita.responsable_planta} />
          </label>
          <button className="btn" type="submit">Guardar datos</button>
        </form>
      </section>

      <section className="section" id="sectores">
        <h2>Sectores recorridos</h2>
        <p className="muted">
          Los sectores son los de la planta: ingreso, filtro sanitario, elaboración, envasado, producto terminado, envases, expedición, limpieza, baño, no conformes, mantenimiento, residuos y plagas. En la recorrida también se mira temperatura, POES, lote y, si corresponde, frutas congeladas.
        </p>
        <form action={guardarSectores}>
          <input type="hidden" name="visita_id" value={id} />
          <div className="checks">
            {sectores.map((sector) => (
              <label className="check" key={sector.id}>
                <input type="checkbox" name="sector" value={sector.id} defaultChecked={elegidosSet.has(sector.id)} />
                <span>
                  {sector.nombre}
                  <small>{sector.detalle}</small>
                </span>
              </label>
            ))}
          </div>
          <label>
            Otro sector
            <input name="otro" maxLength={80} placeholder="Si faltó alguno de la planta" />
          </label>
          <button className="btn" type="submit">Guardar sectores</button>
        </form>
      </section>

      <section className="section" id="guia">
        <h2>Puntos de control</h2>
        <p className="muted">
          Cada punto queda en orden o como desvío, con severidad y plan. Acá no se calcula un puntaje.
        </p>
        {grupos.size === 0 ? (
          <p>Guardá al menos un sector para ver los puntos de esa zona.</p>
        ) : (
          <div className="guia">
            {[...grupos.entries()].map(([sector, lista]) => (
              <article className="card guia-sector" key={sector}>
                <h3>{sector}</h3>
                {lista.map((item) => {
                  const tipo = marca.get(item.id);
                  return (
                    <div className="guia-item" key={item.id}>
                      <p>{item.texto}</p>
                      {tipo === "ok" ? <span className="pill pill-ok">En orden</span> : null}
                      {tipo === "desvio" ? <span className="pill sev-mayor">Cargado como desvío</span> : null}
                      {tipo == null ? (
                        <div className="item-actions">
                          <form action={marcarEnOrden}>
                            <input type="hidden" name="visita_id" value={id} />
                            <input type="hidden" name="item_id" value={item.id} />
                            <button className="btn" type="submit">En orden</button>
                          </form>
                          <Link className="btn btn-ghost" href={`/visitas/${id}?desvio=${item.id}#desvio`}>
                            Registrar desvío
                          </Link>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="section" id="en-orden">
        <h2>Lo que está bien</h2>
        <form className="card" action={agregarConformidad} style={{ padding: 16 }}>
          <input type="hidden" name="visita_id" value={id} />
          <label>
            Sector
            <select name="sector" defaultValue={sectoresOrdenados[0]?.nombre ?? ""}>
              {sectoresOrdenados.map((sector) => (
                <option key={sector.id} value={sector.nombre}>{sector.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            Otro sector
            <input name="otro_sector" maxLength={80} />
          </label>
          <label>
            Qué está en orden
            <textarea name="descripcion" maxLength={2000} placeholder="Por ejemplo: cofias y lavado de manos correctos en elaboración" />
          </label>
          <button className="btn" type="submit">Agregar a lo que está bien</button>
        </form>
        <div className="record-list" style={{ marginTop: 12 }}>
          {conformidades.map((item) => (
            <article className="card record" key={item.id}>
              <header>
                <strong>{item.sector}</strong>
                <form action={quitarConformidad}>
                  <input type="hidden" name="visita_id" value={id} />
                  <input type="hidden" name="id" value={item.id} />
                  <button className="btn btn-ghost" type="submit">Quitar</button>
                </form>
              </header>
              <p>{item.descripcion}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" id="desvio">
        <h2>Desvío</h2>
        <form className={punto ? "card card-focus" : "card"} action={agregarDesvio} style={{ padding: 16 }}>
          <input type="hidden" name="visita_id" value={id} />
          {punto ? <input type="hidden" name="item_id" value={punto.id} /> : null}
          {punto ? <p className="muted">Punto de control: {punto.texto}</p> : null}
          <label>
            Sector
            <select name="sector" defaultValue={punto?.sector ?? sectoresOrdenados[0]?.nombre ?? ""}>
              {sectoresOrdenados.map((sector) => (
                <option key={sector.id} value={sector.nombre}>{sector.nombre}</option>
              ))}
            </select>
          </label>
          <label>
            Otro sector
            <input name="otro_sector" maxLength={80} />
          </label>
          <label>
            Observación
            <textarea
              name="observacion"
              maxLength={4000}
              required
              defaultValue={punto?.texto ?? ""}
              placeholder="Qué se vio en la recorrida"
            />
          </label>
          <fieldset className="choices">
            <legend>Severidad</legend>
            {SEVERIDADES.map((item) => (
              <label key={item.id}>
                <input type="radio" name="severidad" value={item.id} defaultChecked={item.id === "menor"} required />
                {item.label}
              </label>
            ))}
          </fieldset>
          <PhotoField />
          <h3>Plan de acción</h3>
          <label>
            Responsable
            <input name="responsable" maxLength={120} placeholder="Quién lo resuelve" />
          </label>
          <label>
            Plazo
            <input type="date" name="plazo" />
          </label>
          <fieldset className="choices">
            <legend>Estado</legend>
            {ESTADOS_PLAN.map((item) => (
              <label key={item.id}>
                <input type="radio" name="estado" value={item.id} defaultChecked={item.id === "abierto"} />
                {item.label}
              </label>
            ))}
          </fieldset>
          <button className="btn" type="submit">Guardar desvío</button>
        </form>
      </section>

      <section className="section" id="desvios">
        <h2>Desvíos de esta visita</h2>
        {desvios.length === 0 ? <p className="muted">Todavía no hay desvíos.</p> : (
          <div className="record-list">
            {desvios.map((item) => (
              <article className="card record" key={item.id}>
                <header>
                  <span>
                    <Severidad id={item.severidad} /> <EstadoPlan id={item.estado} />
                  </span>
                  <form action={quitarDesvio}>
                    <input type="hidden" name="visita_id" value={id} />
                    <input type="hidden" name="id" value={item.id} />
                    <button className="btn btn-ghost" type="submit">Quitar</button>
                  </form>
                </header>
                <h3>{item.sector}</h3>
                <p>{item.observacion}</p>
                <p className="meta">
                  {item.responsable ? `Responsable: ${item.responsable}. ` : "Sin responsable. "}
                  {item.plazo ? `Plazo: ${formatFecha(item.plazo)}.` : "Sin plazo."}
                  {plazoVencido(item.plazo, item.estado) ? <span className="vencido"> Plazo vencido.</span> : null}
                </p>
                {item.foto_data ? <img className="thumb" src={item.foto_data} alt={`Foto del desvío en ${item.sector}`} /> : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="card section" id="notas" style={{ padding: 16 }}>
        <h2>Resumen y notas</h2>
        <form action={guardarNotas}>
          <input type="hidden" name="visita_id" value={id} />
          <label>
            Resumen de la visita
            <textarea name="resumen" maxLength={4000} defaultValue={visita.resumen} placeholder="Cómo salió la recorrida, en pocas líneas" />
          </label>
          <label>
            Observaciones generales
            <textarea name="observaciones_generales" maxLength={4000} defaultValue={visita.observaciones_generales} />
          </label>
          <label>
            Análisis de agua fisicoquímico
            <select name="agua_fq" defaultValue={visita.agua_fq}>
              {AGUA.map((item) => <option key={item.id || "vacio-fq"} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label>
            Análisis de agua microbiológico
            <select name="agua_micro" defaultValue={visita.agua_micro}>
              {AGUA.map((item) => <option key={item.id || "vacio-micro"} value={item.id}>{item.label}</option>)}
            </select>
          </label>
          <label>
            Control de plagas
            <textarea name="nota_plagas" maxLength={2000} defaultValue={visita.nota_plagas} placeholder="Empresa, habilitación, mapa de trampas, certificado" />
          </label>
          <label>
            Carnets de manipulador
            <textarea name="nota_carnets" maxLength={2000} defaultValue={visita.nota_carnets} placeholder="Si están al día, quiénes vencen" />
          </label>
          <label>
            Documentación
            <textarea name="nota_documentacion" maxLength={2000} defaultValue={visita.nota_documentacion} placeholder="Habilitación municipal, carnets, manual, croquis, análisis de agua" />
          </label>
          <label>
            Temperaturas y equipos de frío
            <textarea name="nota_temperatura" maxLength={2000} defaultValue={visita.nota_temperatura} placeholder="Termómetros, dataloggers, escarcha, burletes, cortina de la cámara" />
          </label>
          <label>
            Registros de producción y saneamiento
            <textarea name="nota_registros" maxLength={2000} defaultValue={visita.nota_registros} placeholder="POES, lote, producción, recepción de envases, despacho" />
          </label>
          <label>
            Frutas congeladas
            <textarea name="nota_frutas" maxLength={2000} defaultValue={visita.nota_frutas} placeholder="Avance del proyecto, ampliación de rubro y HACCP, si se habló" />
          </label>
          <button className="btn" type="submit">Guardar notas</button>
        </form>
      </section>

      <section className="card section" id="cierre" style={{ padding: 16 }}>
        <h2>Cierre de la visita</h2>
        <p className="muted">El nombre cierra el documento. El trazo es opcional y queda en el informe.</p>
        <form action={guardarCierre}>
          <input type="hidden" name="visita_id" value={id} />
          <label>
            Nombre de quien recorre
            <input name="cierre_auditor" maxLength={120} defaultValue={visita.cierre_auditor || visita.auditor} />
          </label>
          <SignaturePad name="firma_auditor" label="Firma de quien recorre" />
          {visita.firma_auditor ? (
            <>
              <img className="firma-guardada" src={visita.firma_auditor} alt="Firma guardada de quien recorre" />
              <label className="check">
                <input type="checkbox" name="quitar_firma_auditor" value="1" />
                <span>Quitar la firma guardada de quien recorre</span>
              </label>
            </>
          ) : null}
          <label>
            Nombre de quien atiende la planta
            <input name="cierre_planta" maxLength={120} defaultValue={visita.cierre_planta || visita.responsable_planta} />
          </label>
          <SignaturePad name="firma_planta" label="Firma de quien atiende la planta" />
          {visita.firma_planta ? (
            <>
              <img className="firma-guardada" src={visita.firma_planta} alt="Firma guardada de planta" />
              <label className="check">
                <input type="checkbox" name="quitar_firma_planta" value="1" />
                <span>Quitar la firma guardada de planta</span>
              </label>
            </>
          ) : null}
          <div className="row-actions">
            <button className="btn btn-ghost" type="submit" name="accion" value="guardar">Guardar cierre</button>
            <button className="btn" type="submit" name="accion" value="cerrar">Cerrar visita</button>
            {visita.estado === "cerrada" ? (
              <button className="btn btn-ghost" type="submit" name="accion" value="reabrir">Reabrir</button>
            ) : null}
          </div>
        </form>
      </section>

      <section className="section">
        {sp.eliminar === "1" ? (
          <form action={eliminarVisita}>
            <input type="hidden" name="visita_id" value={id} />
            <p>Se borra esta recorrida, con lo que está en orden y los desvíos.</p>
            <div className="row-actions">
              <button className="btn btn-danger" type="submit">Sí, eliminar</button>
              <Link className="btn btn-ghost" href={`/visitas/${id}`}>Cancelar</Link>
            </div>
          </form>
        ) : (
          <Link href={`/visitas/${id}?eliminar=1`}>Eliminar recorrida</Link>
        )}
        <p className="muted">{EMPRESA.razonSocial} · {EMPRESA.domicilio}</p>
      </section>
    </main>
  );
}
