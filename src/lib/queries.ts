import { sql } from "@/lib/db";

export type VisitaLista = {
  id: number;
  codigo: string;
  fecha: string;
  hora: string;
  auditor: string;
  responsable_planta: string;
  estado: string;
  desvios: number;
  abiertos: number;
  en_orden: number;
  sectores: string | null;
};

export type Visita = {
  id: number;
  codigo: string;
  fecha: string;
  hora: string;
  auditor: string;
  responsable_planta: string;
  resumen: string;
  observaciones_generales: string;
  agua_fq: string;
  agua_micro: string;
  nota_plagas: string;
  nota_carnets: string;
  nota_documentacion: string;
  nota_temperatura: string;
  nota_registros: string;
  nota_frutas: string;
  estado: string;
  cierre_auditor: string;
  firma_auditor: string | null;
  cierre_planta: string;
  firma_planta: string | null;
  cerrado_en: string | null;
};

export type Sector = {
  id: number;
  nombre: string;
  detalle: string;
  orden: number;
};

export type ItemControl = {
  id: number;
  texto: string;
  orden: number;
  sector_id: number;
  sector: string;
  sector_orden: number;
};

export type Conformidad = {
  id: number;
  sector: string;
  descripcion: string;
  item_control_id: number | null;
};

export type Desvio = {
  id: number;
  visita_id: number;
  sector: string;
  observacion: string;
  severidad: string;
  foto_data: string | null;
  foto_nombre: string | null;
  responsable: string;
  plazo: string | null;
  estado: string;
  item_control_id: number | null;
};

export type DesvioSeguimiento = Desvio & {
  codigo: string;
  fecha: string;
  auditor: string;
  tiene_foto: boolean;
};

export async function listarVisitas(): Promise<VisitaLista[]> {
  return sql<VisitaLista>(
    `select v.id, v.codigo, v.fecha::text as fecha, v.hora, v.auditor, v.responsable_planta, v.estado,
            (select count(*)::int from no_conformidades n where n.visita_id = v.id) as desvios,
            (select count(*)::int from no_conformidades n where n.visita_id = v.id and n.estado <> 'cerrado') as abiertos,
            (select count(*)::int from conformidades c where c.visita_id = v.id) as en_orden,
            (select string_agg(s.nombre, ' · ' order by s.orden)
               from visita_sectores vs
               join sectores s on s.id = vs.sector_id
              where vs.visita_id = v.id) as sectores
       from visitas v
      order by v.fecha desc, v.id desc`,
  );
}

export async function contarAbiertos(): Promise<number> {
  const rows = await sql<{ n: number }>(
    "select count(*)::int as n from no_conformidades where estado <> 'cerrado'",
  );
  return rows[0]?.n ?? 0;
}

export async function obtenerVisita(id: number): Promise<Visita | null> {
  const rows = await sql<Visita>(
    `select id, codigo, fecha::text as fecha, hora, auditor, responsable_planta, resumen,
            observaciones_generales, agua_fq, agua_micro, nota_plagas, nota_carnets, nota_documentacion,
            nota_temperatura, nota_registros, nota_frutas,
            estado, cierre_auditor, firma_auditor, cierre_planta, firma_planta, cerrado_en::text as cerrado_en
       from visitas where id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function listarSectores(): Promise<Sector[]> {
  return sql<Sector>(
    "select id, nombre, detalle, orden from sectores where activo order by orden, id",
  );
}

export async function sectoresDeVisita(visitaId: number): Promise<number[]> {
  const rows = await sql<{ sector_id: number }>(
    "select sector_id from visita_sectores where visita_id = $1",
    [visitaId],
  );
  return rows.map((row) => row.sector_id);
}

export async function itemsDeVisita(visitaId: number): Promise<ItemControl[]> {
  return sql<ItemControl>(
    `select i.id, i.texto, i.orden, i.sector_id, s.nombre as sector, s.orden as sector_orden
       from items_control i
       join sectores s on s.id = i.sector_id
       join visita_sectores vs on vs.sector_id = s.id
      where vs.visita_id = $1
      order by s.orden, i.orden, i.id`,
    [visitaId],
  );
}

export async function listarConformidades(visitaId: number): Promise<Conformidad[]> {
  return sql<Conformidad>(
    `select id, sector, descripcion, item_control_id
       from conformidades
      where visita_id = $1
      order by sector, id`,
    [visitaId],
  );
}

export async function listarDesvios(visitaId: number): Promise<Desvio[]> {
  return sql<Desvio>(
    `select id, visita_id, sector, observacion, severidad, foto_data, foto_nombre,
            responsable, plazo::text as plazo, estado, item_control_id
       from no_conformidades
      where visita_id = $1
      order by case severidad
                 when 'critica' then 1
                 when 'mayor' then 2
                 when 'menor' then 3
                 else 4
               end, id`,
    [visitaId],
  );
}

export async function listarAbiertos(exceptoVisitaId?: number): Promise<DesvioSeguimiento[]> {
  const rows = await sql<DesvioSeguimiento>(
    `select n.id, n.visita_id, n.sector, n.observacion, n.severidad,
            null::text as foto_data, n.foto_nombre, n.responsable, n.plazo::text as plazo,
            n.estado, n.item_control_id, v.codigo, v.fecha::text as fecha, v.auditor,
            (n.foto_data is not null and n.foto_data <> '') as tiene_foto
       from no_conformidades n
       join visitas v on v.id = n.visita_id
      where n.estado <> 'cerrado'
        and ($1::int is null or n.visita_id <> $1)
      order by case n.severidad
                 when 'critica' then 1
                 when 'mayor' then 2
                 when 'menor' then 3
                 else 4
               end, n.plazo nulls last, v.fecha, n.id`,
    [exceptoVisitaId ?? null],
  );
  return rows.map((row) => ({
    ...row,
    tiene_foto: row.tiene_foto === true || String(row.tiene_foto) === "t" || String(row.tiene_foto) === "1",
  }));
}

export async function listarSeguimiento(): Promise<DesvioSeguimiento[]> {
  return listarAbiertos();
}
