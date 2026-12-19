import { PERFIL } from "@perfil";
import type { Catalogo, Id, ItemRotina, Periodo } from "../catalogo/tipos";
import type { Variante } from "./fim-de-semana";

// Ordem em que os períodos aparecem no dia (os do perfil).
export const PERIODOS: readonly Periodo[] = PERFIL.periodos.ids;

// Itens da fase que caem no dia da semana de `data`, agrupados pelos períodos do perfil
// (todas as chaves sempre existem). Pura: a data vem de fora. Item com `variante` só entra
// quando `fimDeSemana` é a mesma.
export function itensDoDia(c: Catalogo, faseId: Id, data: Date, fimDeSemana?: Variante): Record<Periodo, ItemRotina[]> {
  const grupos = Object.fromEntries(PERIODOS.map((p) => [p, [] as ItemRotina[]])) as Record<Periodo, ItemRotina[]>;
  const fase = c.fases.find((f) => f.id === faseId);
  if (!fase) return grupos;
  const dia = data.getDay();
  const porId = new Map(c.itens.map((i) => [i.id, i]));
  for (const id of fase.itens) {
    const item = porId.get(id);
    if (item && item.dias.includes(dia) && (!item.variante || item.variante === fimDeSemana)) grupos[item.periodo].push(item);
  }
  return grupos;
}

/**
 * Este toque (marcar `itemId`) fecha o período? `marcadas` já inclui os toques ainda não gravados.
 * Única regra de "fechou" do app: o Início e o item aberto comemoram a partir dela.
 */
export function gestoFechaPeriodo(itensDoPeriodo: readonly ItemRotina[], marcadas: ReadonlySet<Id>, itemId: Id): boolean {
  const cobrados = itensDoPeriodo.filter((i) => !i.opcional); // item opcional nunca segura nem fecha (E6, Task 12)
  return cobrados.some((i) => i.id === itemId) && cobrados.every((i) => i.id === itemId || marcadas.has(i.id));
}
