import type { Academia, Id } from "../catalogo/tipos";

/** Uma ida ao treino. Sem `fimEm` é rascunho (aberta); com `fimEm`, concluída. */
export interface Sessao {
  id?: number;
  treino: Id;
  data: string; // AAAA-MM-DD
  academia: Academia; // academia em que a sessão começou (trocar no meio não muda; ninguém decide nada por ela)
  inicioEm: number;
  fimEm?: number;
}

/** Uma linha da sessão, única por (sessão, prescrição, ordem). */
export interface Serie {
  id?: number;
  sessaoId: number;
  prescricao: Id; // o `exercicio` da prescrição
  exercicio: Id; // o feito de verdade
  ordem: number; // 0.. dentro da prescrição
  kg: number | null;
  reps: number | null;
  feitoEm?: number;
}
