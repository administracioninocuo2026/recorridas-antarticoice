/** Datos de la planta. El domicilio de las visitas y de la guía RNE es Paraná 4368/70.
 *  La planilla de preauditoría anotaba Paraná 4388. Mail y teléfono no estaban cargados. */

export const EMPRESA = {
  razonSocial: "Antártico Ice SRL",
  planta: "Planta elaboradora de hielo",
  producto: "Hielo marca Cubito",
  domicilio: "Paraná 4368/70, Munro, Buenos Aires",
  contacto: "Diego",
  direccionTecnica: "Lic. Cecilia Ledesma",
  gerenteGeneral: "Pablo Cruz",
  proceso:
    "El agua pasa por ósmosis inversa y por el tanque pulmón de 500 litros. La fabricadora arma el hielo, se envasa, se sella y el bin entra a la cámara de producto terminado por la izquierda.",
  equipos: [
    "ósmosis inversa y filtro",
    "tanque pulmón de 500 L y tanque de agua filtrada",
    "fabricadora de hielo, envasadora y selladora",
    "cortadora y balanza",
    "cámara de semielaborado y cámara de producto terminado",
    "freezers de producto terminado 1 a 5",
    "freezers de semielaborado 1 y 2",
  ],
};

export const SEVERIDADES = [
  { id: "observacion", label: "Observación" },
  { id: "menor", label: "Menor" },
  { id: "mayor", label: "Mayor" },
  { id: "critica", label: "Crítica" },
] as const;

export const ESTADOS_PLAN = [
  { id: "abierto", label: "Abierto" },
  { id: "en_curso", label: "En curso" },
  { id: "cerrado", label: "Cerrado" },
] as const;

export const AGUA = [
  { id: "", label: "Sin dato" },
  { id: "vigente", label: "Vigente" },
  { id: "por_vencer", label: "Por vencer" },
  { id: "vencido", label: "Vencido" },
  { id: "no_visto", label: "No se vio" },
] as const;

export type SeveridadId = (typeof SEVERIDADES)[number]["id"];
export type EstadoPlanId = (typeof ESTADOS_PLAN)[number]["id"];

const SEVERIDAD_IDS = new Set<string>(SEVERIDADES.map((item) => item.id));
const ESTADO_IDS = new Set<string>(ESTADOS_PLAN.map((item) => item.id));
const AGUA_IDS = new Set<string>(AGUA.map((item) => item.id));

export function esSeveridad(value: string): value is SeveridadId {
  return SEVERIDAD_IDS.has(value);
}

export function esEstadoPlan(value: string): value is EstadoPlanId {
  return ESTADO_IDS.has(value);
}

export function esAgua(value: string): boolean {
  return AGUA_IDS.has(value);
}

export function labelSeveridad(id: string): string {
  return SEVERIDADES.find((item) => item.id === id)?.label ?? id;
}

export function labelEstado(id: string): string {
  return ESTADOS_PLAN.find((item) => item.id === id)?.label ?? id;
}

export function labelAgua(id: string): string {
  return AGUA.find((item) => item.id === id)?.label ?? "Sin dato";
}
