import type { Fatia } from "@/catalogo/juntar";
import type { Id, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { ITENS_SONO } from "./sono";

// Fatia da leitura (E6, Task 15).
//
// - Item: leitura antes de dormir, só nas vésperas de dia útil (domingo a quinta): sexta e sábado a noite é livre.
//   Ocupa o tempo entre o PC desligado e a luz apagada; o lembrete "ler" toca logo depois do PC (Task 22), então o
//   item não promete minutos (polimento final: eram "30 min", mas a leitura começa uns minutos depois do PC). No papel e com luz baixa (decisão dela, carry da Task 14).
// - Níveis (atributos.ts): leitura-n2 conta o item; leitura-n3 declarado. O N1 do objetivo (10 min) virou o "mais
//   fácil" da instrução: a noite difícil ainda marca.
// - Fontes: objetivo-2026-12 §4 (sono N3 com a leitura da rampa; leitura N1 10 min, N2 o tempo inteiro); docs/OBJETIVO.md §5;
//   Chang et al., PNAS 2015 (ler num aparelho com tela atrasou o sono e o deixou menos reparador que o livro
//   impresso; 12 adultos); Grønli et al., 2016 (tablet × livro na cama: menos sono profundo); estudos pequenos, por
//   isso evidência fraca. Os links ficam no relatório da tarefa.

const VESPERA = [0, 1, 2, 3, 4]; // véspera de dia útil: sexta e sábado a noite é livre
const nome = (id: string) => ITENS_SONO.find((i) => i.id === id)?.nome ?? id;
const PC = nome("pc-desligado");
const LUZ = nome("luz-apagada");

export const ITENS_LEITURA: ItemRotina[] = [
  {
    id: "leitura", nome: "Leitura", resumo: "no papel, luz baixa, até a luz apagada", periodo: "antes-dormir", dias: VESPERA,
    instrucao: "leitura", atributo: "leitura",
  },
];

export const INSTRUCOES_LEITURA: Record<Id, Instrucao> = {
  leitura: {
    praQueServe:
      "Fechar o dia longe da tela e dar tempo pro sono chegar. Ler no papel com luz baixa ocupa a cabeça sem a luz que segura o sono. E é tempo seu, de prazer, numa rotina que hoje gira em volta do trabalho.",
    quanto: `Na cama, depois do item ${PC} e até a luz apagada (item ${LUZ}), de domingo a quinta. O lembrete toca logo depois do PC. Sexta e sábado a noite é livre.`,
    passos: [
      "Com o PC desligado e o celular carregando longe, deite com o livro.",
      "Deixe acesa só a luz baixa e amarelada, do lado ou atrás de você, nunca no rosto.",
      "Leia no papel o que dá prazer: romance, fantasia, quadrinho, mangá ou livro de RPG.",
      "Quando os olhos pesarem ou chegar a hora da luz apagada, marque a página e feche.",
      `Na hora da luz apagada, levante, marque a leitura junto com o item ${LUZ} e deixe o celular longe de novo.`,
    ],
    praRenderMais:
      "Em estudos pequenos, quem leu num tablet ou num aparelho com tela antes de dormir pegou no sono mais tarde e dormiu menos profundo do que quem leu o mesmo texto no livro impresso. Livro não precisa custar: biblioteca pública, sebo, troca com amigas e o que já está na estante.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto:
      "Os olhos pesam antes do fim do tempo, ou você fecha o livro com vontade de continuar amanhã. E o sono vem logo depois da luz apagada.",
    errosComuns: [
      "Ler no celular ou no tablet → a tela perto do rosto é justamente o que a leitura tira da noite.",
      "Livro de trabalho ou de estudo → aqui é leitura de prazer; estudo é de dia.",
      "Luz do teto acesa → só a luz baixa e amarelada.",
      "Passar da hora porque a história prendeu → marque a página na hora da luz apagada; a história espera.",
    ],
    adaptar: {
      maisFacil: "Noite difícil: 10 min, ou só umas páginas. Ainda marca.",
      maisDificil: "No fim, escreva numa linha uma ideia que o livro deu pra sua mesa de RPG ou pras suas histórias.",
    },
  },
};

export const LEITURA_FATIA = { itens: ITENS_LEITURA, instrucoes: INSTRUCOES_LEITURA } satisfies Fatia;
