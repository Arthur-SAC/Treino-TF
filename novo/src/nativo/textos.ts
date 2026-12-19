import type { TipoMedir } from "../medir/calendario";

// Os textos das notificações (E6, Task 22). Vão pra tela de bloqueio: são neutros, sem botão de ação (tocar abre o
// item), e passam no `expoe` do perfil (teste em tests/nativo/textos.test.ts, com tudo o que o planejador gera).
// O lembrete que abre um item usa o nome e o resumo do item (conteúdo do perfil, já conferido pelo validarCatalogo);
// aqui moram só os textos do motor.

export const TEXTOS_LEMBRETE = {
  pausa: {
    titulo: "Pausa",
    /** A posição da vez, pelo título da instrução, igual ao "Agora" da tela. */
    corpo: (posicao: string) => `Agora: ${posicao}`,
    /** Perfil sem posições. */
    semPosicao: "Levante e mude de posição",
    /** Com `beberNaPausa`: a pausa lembra a água também (a água não toca separada nesse dia). */
    comAgua: (corpo: string) => `${corpo} · Beba uns goles de água`,
  },
  treino: { titulo: "Treino" },
  pc: { corpo: (deitar: string) => `Deitar às ${deitar}` },
  ler: { corpo: (deitar: string) => `Até ${deitar}` },
  medir: {
    titulo: { pesagem: "Pesagem", completo: "Medidas" } satisfies Record<TipoMedir, string>,
    corpo: "Em jejum, antes do café",
  },
} as const;

/** O "Testar" de /ajustes (Task 23; o guia da Task 24 usa): uma notificação em 10 s no canal dos lembretes. */
export const TEXTO_TESTE = { titulo: "Teste do Treino", corpo: "Se tocou, está certo." } as const;

/** O canal próprio dos lembretes no Android (G45: importância alta, visibilidade privada na tela bloqueada). */
export const TEXTO_CANAL = { nome: "Lembretes", descricao: "Lembretes da rotina" } as const;
