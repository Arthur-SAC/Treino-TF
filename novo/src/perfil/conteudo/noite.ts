import type { Catalogo, Id } from "@/catalogo/tipos";
import { PERIODO_NOITE_LIVRE } from "../vocabulario";

// O teto de app à noite (OBJETIVO §9; NOITE_APP_MAX_MIN em metas.ts): a noite com a noiva é intocável e o bloco do app
// cabe em 30 min. A noite é o período de antes de dormir. Cada item da noite diz aqui quanto pesa, em minutos, no pior
// caso (o nível mais alto que ele tem); o teste (tests/perfil/conteudo/noite.test.ts) soma por fase, dia e fim de semana
// A/B e exige que todo item da noite esteja na tabela.
//
// - Os minutos são ESTIMATIVAS por item (o tempo típico de quem já pegou o jeito, arredondado pra cima), não medição
//   dela. O teste só garante que não ficam abaixo do "N min" que a própria instrução promete.
// - Conferido na revisão do lote 4 (2026-12-21): hidratante do corpo e máscara do cabelo são do período de depois do
//   trabalho em todo dia, fim de semana incluído (depois do banho), então não caem na noite; o cabelo pra dormir cai na
//   noite todo dia e já está na conta. Se algum item mudar pra noite, o teste exige que ele entre nesta tabela.
// - Leitura no papel não conta no teto (decisão 21 da conferência de 2026-12-21): é o descanso dela, sem tela.
// - PC desligado e luz apagada são marcos de horário, não tarefa: 0.
// - Pele à noite: 5 no pior caso (sabonete + gel da noite e niacinamida nas dobras, do nível 2 da Pele).
// - Quando passar do teto, o item muda de dia ou de período; nada que ela decidiu sai.

export const MINUTOS_NA_NOITE: Record<Id, number> = {
  "pc-desligado": 0,
  aparador: 10,
  liso: 10,
  "pele-noite": 5,
  "cabelo-noite": 2,
  leitura: 0,
  gastos: 2,
  "core-profundo": 5,
  "luz-apagada": 0,
};

/** Minutos de app na noite de `dia` (0 = domingo) na fase, com o fim de semana `variante`. Item sem minutos conta 0. */
export function minutosDaNoite(c: Catalogo, faseId: Id, dia: number, variante: "A" | "B"): number {
  const fase = c.fases.find((f) => f.id === faseId);
  if (!fase) return 0;
  const porId = new Map(c.itens.map((i) => [i.id, i]));
  let total = 0;
  for (const id of fase.itens) {
    const i = porId.get(id);
    if (!i || i.periodo !== PERIODO_NOITE_LIVRE || !i.dias.includes(dia)) continue;
    if (i.variante && i.variante !== variante) continue;
    total += MINUTOS_NA_NOITE[id] ?? 0;
  }
  return total;
}
