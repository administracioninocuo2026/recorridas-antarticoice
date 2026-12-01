import { labelEstado, labelSeveridad } from "@/lib/empresa";

export function Severidad({ id }: { id: string }) {
  return <span className={`pill sev-${id}`}>{labelSeveridad(id)}</span>;
}

export function EstadoPlan({ id }: { id: string }) {
  return <span className={`pill est-${id}`}>{labelEstado(id)}</span>;
}
