import type { Catalogo, IdMedida } from "../catalogo/tipos";

/** As medidas da fita na ordem de medir: a do catálogo, sem o peso do corpo (que é da balança). */
export function ordemDaFita(c: Catalogo, pesoCorporal: IdMedida): IdMedida[] {
  return c.medidas.map((m) => m.id).filter((id) => id !== pesoCorporal);
}
