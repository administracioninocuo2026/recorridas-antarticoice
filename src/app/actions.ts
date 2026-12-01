"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { esAgua, esEstadoPlan, esSeveridad } from "@/lib/empresa";

const FOTO = /^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=\r\n]+$/i;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^\d{2}:\d{2}$/;

function clip(value: FormDataEntryValue | null, max: number): string {
  return String(value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

function textoLargo(value: FormDataEntryValue | null, max: number): string {
  return String(value ?? "").trim().slice(0, max);
}

function parseId(value: FormDataEntryValue | null): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function refresh(): void {
  revalidatePath("/", "layout");
}

function volver(path: string, error = ""): never {
  const join = path.includes("?") ? "&" : "?";
  const target = error ? `${path}${join}error=${encodeURIComponent(error)}` : path;
  redirect(target);
}

function leerImagen(value: string, max: number): string | null | "invalid" {
  const clean = value.trim();
  if (!clean) return null;
  if (clean.length > max || !FOTO.test(clean)) return "invalid";
  return clean;
}

async function sectorCanonico(nombre: string): Promise<string> {
  const clean = nombre.trim().slice(0, 80);
  if (!clean) return "";
  const found = await sql<{ nombre: string }>(
    "select nombre from sectores where lower(nombre) = lower($1) limit 1",
    [clean],
  );
  if (found[0]) return found[0].nombre;
  await sql(
    `insert into sectores (nombre, detalle, orden)
     values ($1, 'Agregado durante una recorrida', (select coalesce(max(orden), 0) + 10 from sectores))`,
    [clean],
  );
  return clean;
}

async function vincularSector(visitaId: number, nombre: string): Promise<void> {
  await sql(
    `insert into visita_sectores (visita_id, sector_id)
     select $1, id from sectores where nombre = $2
     on conflict do nothing`,
    [visitaId, nombre],
  );
}

function sectorDelFormulario(formData: FormData): string {
  const otro = clip(formData.get("otro_sector"), 80);
  if (otro) return otro;
  return clip(formData.get("sector"), 80);
}

export async function crearVisita(formData: FormData): Promise<void> {
  const fecha = clip(formData.get("fecha"), 10);
  const auditor = clip(formData.get("auditor"), 120);
  const hora = clip(formData.get("hora"), 5);
  const responsable = clip(formData.get("responsable_planta"), 120);
  if (!FECHA.test(fecha)) volver("/", "Indicá la fecha de la visita.");
  if (auditor.length < 2) volver("/", "Indicá quién recorre.");
  if (hora && !HORA.test(hora)) volver("/", "La hora no es válida.");

  const rows = await sql<{ id: number }>(
    `insert into visitas (codigo, fecha, hora, auditor, responsable_planta)
     values ($1, $2::date, $3, $4, $5)
     returning id`,
    [`TMP-${randomUUID()}`, fecha, hora, auditor, responsable],
  );
  const id = rows[0]?.id;
  if (!id) volver("/", "No se pudo abrir la recorrida.");
  await sql("update visitas set codigo = $1 where id = $2", [`REC-${String(id).padStart(4, "0")}`, id]);
  refresh();
  redirect(`/visitas/${id}`);
}

export async function guardarDatos(formData: FormData): Promise<void> {
  const id = parseId(formData.get("visita_id"));
  if (!id) volver("/", "No encontramos la recorrida.");
  const fecha = clip(formData.get("fecha"), 10);
  const auditor = clip(formData.get("auditor"), 120);
  const hora = clip(formData.get("hora"), 5);
  const responsable = clip(formData.get("responsable_planta"), 120);
  if (!FECHA.test(fecha)) volver(`/visitas/${id}`, "Indicá la fecha de la visita.");
  if (auditor.length < 2) volver(`/visitas/${id}`, "Indicá quién recorre.");
  if (hora && !HORA.test(hora)) volver(`/visitas/${id}`, "La hora no es válida.");
  await sql(
    `update visitas
        set fecha = $1::date, hora = $2, auditor = $3, responsable_planta = $4
      where id = $5`,
    [fecha, hora, auditor, responsable, id],
  );
  refresh();
  volver(`/visitas/${id}#datos`);
}

export async function guardarSectores(formData: FormData): Promise<void> {
  const id = parseId(formData.get("visita_id"));
  if (!id) volver("/", "No encontramos la recorrida.");
  const ids = formData
    .getAll("sector")
    .map((value) => Number(value))
    .filter((value) => Number.isInteger(value) && value > 0);
  const otro = clip(formData.get("otro"), 80);
  if (otro) {
    const nombre = await sectorCanonico(otro);
    const rows = await sql<{ id: number }>("select id from sectores where nombre = $1", [nombre]);
    if (rows[0]) ids.push(rows[0].id);
  }
  const unique = [...new Set(ids)];
  await sql("delete from visita_sectores where visita_id = $1", [id]);
  for (const sectorId of unique) {
    await sql(
      "insert into visita_sectores (visita_id, sector_id) select $1, id from sectores where id = $2 and activo",
      [id, sectorId],
    );
  }
  refresh();
  volver(`/visitas/${id}#sectores`);
}

export async function guardarNotas(formData: FormData): Promise<void> {
  const id = parseId(formData.get("visita_id"));
  if (!id) volver("/", "No encontramos la recorrida.");
  const aguaFq = clip(formData.get("agua_fq"), 20);
  const aguaMicro = clip(formData.get("agua_micro"), 20);
  if (!esAgua(aguaFq) || !esAgua(aguaMicro)) {
    volver(`/visitas/${id}#notas`, "El estado del análisis de agua no es válido.");
  }
  await sql(
    `update visitas
        set resumen = $1,
            observaciones_generales = $2,
            agua_fq = $3,
            agua_micro = $4,
            nota_plagas = $5,
            nota_carnets = $6,
            nota_documentacion = $7,
            nota_temperatura = $8,
            nota_registros = $9,
            nota_frutas = $10
      where id = $11`,
    [
      textoLargo(formData.get("resumen"), 4000),
      textoLargo(formData.get("observaciones_generales"), 4000),
      aguaFq,
      aguaMicro,
      textoLargo(formData.get("nota_plagas"), 2000),
      textoLargo(formData.get("nota_carnets"), 2000),
      textoLargo(formData.get("nota_documentacion"), 2000),
      textoLargo(formData.get("nota_temperatura"), 2000),
      textoLargo(formData.get("nota_registros"), 2000),
      textoLargo(formData.get("nota_frutas"), 2000),
      id,
    ],
  );
  refresh();
  volver(`/visitas/${id}#notas`);
}

export async function marcarEnOrden(formData: FormData): Promise<void> {
  const visitaId = parseId(formData.get("visita_id"));
  const itemId = parseId(formData.get("item_id"));
  if (!visitaId || !itemId) volver("/", "Falta el punto de control.");
  const items = await sql<{ texto: string; sector: string }>(
    `select i.texto, s.nombre as sector
       from items_control i
       join sectores s on s.id = i.sector_id
      where i.id = $1`,
    [itemId],
  );
  const item = items[0];
  if (!item) volver(`/visitas/${visitaId}#guia`, "Ese punto de control no existe.");
  const ya = await sql<{ tipo: string }>(
    `select 'ok' as tipo from conformidades where visita_id = $1 and item_control_id = $2
     union all
     select 'desvio' from no_conformidades where visita_id = $1 and item_control_id = $2
     limit 1`,
    [visitaId, itemId],
  );
  if (ya[0]) {
    volver(`/visitas/${visitaId}#guia`, "Ese punto ya está registrado en la visita.");
  }
  await sql(
    `insert into conformidades (visita_id, sector, descripcion, item_control_id)
     values ($1, $2, $3, $4)`,
    [visitaId, item.sector, item.texto, itemId],
  );
  refresh();
  volver(`/visitas/${visitaId}#guia`);
}

export async function agregarConformidad(formData: FormData): Promise<void> {
  const visitaId = parseId(formData.get("visita_id"));
  if (!visitaId) volver("/", "No encontramos la recorrida.");
  const sector = await sectorCanonico(sectorDelFormulario(formData));
  const descripcion = textoLargo(formData.get("descripcion"), 2000);
  if (!sector || descripcion.length < 3) {
    volver(`/visitas/${visitaId}#en-orden`, "Indicá el sector y qué está en orden.");
  }
  await sql(
    "insert into conformidades (visita_id, sector, descripcion) values ($1, $2, $3)",
    [visitaId, sector, descripcion],
  );
  await vincularSector(visitaId, sector);
  refresh();
  volver(`/visitas/${visitaId}#en-orden`);
}

export async function quitarConformidad(formData: FormData): Promise<void> {
  const visitaId = parseId(formData.get("visita_id"));
  const id = parseId(formData.get("id"));
  if (!visitaId || !id) volver("/", "No encontramos el registro.");
  await sql("delete from conformidades where id = $1 and visita_id = $2", [id, visitaId]);
  refresh();
  volver(`/visitas/${visitaId}#en-orden`);
}

export async function agregarDesvio(formData: FormData): Promise<void> {
  const visitaId = parseId(formData.get("visita_id"));
  if (!visitaId) volver("/", "No encontramos la recorrida.");
  const itemId = parseId(formData.get("item_id"));
  const sector = await sectorCanonico(sectorDelFormulario(formData));
  let observacion = textoLargo(formData.get("observacion"), 4000);
  const severidad = clip(formData.get("severidad"), 20);
  const estado = clip(formData.get("estado"), 20);
  const responsable = clip(formData.get("responsable"), 120);
  const plazo = clip(formData.get("plazo"), 10);
  const fotoNombre = clip(formData.get("foto_nombre"), 180);
  const foto = leerImagen(String(formData.get("foto_data") ?? ""), 1_400_000);

  if (!sector) volver(`/visitas/${visitaId}#desvio`, "Indicá el sector del desvío.");
  if (!esSeveridad(severidad)) volver(`/visitas/${visitaId}#desvio`, "Elegí la severidad.");
  if (!esEstadoPlan(estado)) volver(`/visitas/${visitaId}#desvio`, "Elegí el estado del plan.");
  if (plazo && !FECHA.test(plazo)) volver(`/visitas/${visitaId}#desvio`, "El plazo no es una fecha válida.");
  if (foto === "invalid") {
    volver(`/visitas/${visitaId}#desvio`, "La foto tiene que ser una imagen chica (JPEG, PNG o WebP).");
  }
  if (itemId) {
    const ya = await sql<{ id: number }>(
      "select id from no_conformidades where visita_id = $1 and item_control_id = $2 limit 1",
      [visitaId, itemId],
    );
    if (ya[0]) volver(`/visitas/${visitaId}#desvios`, "Ese punto ya tiene un desvío en esta visita.");
    if (observacion.length < 3) {
      const items = await sql<{ texto: string }>("select texto from items_control where id = $1", [itemId]);
      observacion = items[0]?.texto ?? "";
    }
  }
  if (observacion.length < 3) {
    volver(`/visitas/${visitaId}#desvio`, "Escribí qué se observó.");
  }

  await sql(
    `insert into no_conformidades
       (visita_id, sector, observacion, severidad, foto_data, foto_nombre, responsable, plazo, estado, item_control_id)
     values ($1, $2, $3, $4, $5, $6, $7, $8::date, $9, $10)`,
    [visitaId, sector, observacion, severidad, foto, fotoNombre || null, responsable, plazo || null, estado, itemId],
  );
  await vincularSector(visitaId, sector);
  refresh();
  volver(`/visitas/${visitaId}#desvios`);
}

export async function quitarDesvio(formData: FormData): Promise<void> {
  const visitaId = parseId(formData.get("visita_id"));
  const id = parseId(formData.get("id"));
  if (!visitaId || !id) volver("/", "No encontramos el desvío.");
  await sql("delete from no_conformidades where id = $1 and visita_id = $2", [id, visitaId]);
  refresh();
  volver(`/visitas/${visitaId}#desvios`);
}

export async function actualizarSeguimiento(formData: FormData): Promise<void> {
  const id = parseId(formData.get("id"));
  const estado = clip(formData.get("estado"), 20);
  const responsable = clip(formData.get("responsable"), 120);
  const plazo = clip(formData.get("plazo"), 10);
  if (!id) volver("/seguimiento", "No encontramos el desvío.");
  if (!esEstadoPlan(estado)) volver("/seguimiento", "Elegí un estado válido.");
  if (plazo && !FECHA.test(plazo)) volver("/seguimiento", "El plazo no es una fecha válida.");
  await sql(
    `update no_conformidades
        set estado = $1, responsable = $2, plazo = $3::date, updated_at = now()
      where id = $4`,
    [estado, responsable, plazo || null, id],
  );
  refresh();
  volver("/seguimiento");
}

export async function guardarCierre(formData: FormData): Promise<void> {
  const id = parseId(formData.get("visita_id"));
  if (!id) volver("/", "No encontramos la recorrida.");
  const accion = clip(formData.get("accion"), 20);
  const cierreAuditor = clip(formData.get("cierre_auditor"), 120);
  const cierrePlanta = clip(formData.get("cierre_planta"), 120);
  const firmaAuditor = leerImagen(String(formData.get("firma_auditor") ?? ""), 500_000);
  const firmaPlanta = leerImagen(String(formData.get("firma_planta") ?? ""), 500_000);
  if (firmaAuditor === "invalid" || firmaPlanta === "invalid") {
    volver(`/visitas/${id}#cierre`, "La firma tiene que ser una imagen chica.");
  }

  const actuales = await sql<{
    estado: string;
    firma_auditor: string | null;
    firma_planta: string | null;
  }>("select estado, firma_auditor, firma_planta from visitas where id = $1", [id]);
  const actual = actuales[0];
  if (!actual) volver("/", "No encontramos la recorrida.");

  let estado = actual.estado;
  if (accion === "cerrar") {
    if (cierreAuditor.length < 2 || cierrePlanta.length < 2) {
      volver(`/visitas/${id}#cierre`, "Para cerrar, completá el nombre de quien recorre y de quien atiende la planta.");
    }
    estado = "cerrada";
  } else if (accion === "reabrir") {
    estado = "en_curso";
  }

  let firmaA = actual.firma_auditor;
  let firmaP = actual.firma_planta;
  if (formData.get("quitar_firma_auditor") === "1") firmaA = null;
  if (formData.get("quitar_firma_planta") === "1") firmaP = null;
  if (firmaAuditor) firmaA = firmaAuditor;
  if (firmaPlanta) firmaP = firmaPlanta;

  await sql(
    `update visitas
        set cierre_auditor = $1,
            cierre_planta = $2,
            firma_auditor = $3,
            firma_planta = $4,
            estado = $5,
            cerrado_en = case when $5 = 'cerrada' then coalesce(cerrado_en, now()) else null end
      where id = $6`,
    [cierreAuditor, cierrePlanta, firmaA, firmaP, estado, id],
  );
  refresh();
  volver(`/visitas/${id}#cierre`);
}

export async function eliminarVisita(formData: FormData): Promise<void> {
  const id = parseId(formData.get("visita_id"));
  if (!id) volver("/", "No encontramos la recorrida.");
  await sql("delete from visitas where id = $1", [id]);
  refresh();
  redirect("/");
}
