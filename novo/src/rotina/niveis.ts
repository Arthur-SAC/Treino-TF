// Avaliação pura: critério, nível por atributo e progresso da fase. Sem relógio, sem banco.
import type { Atributo, Catalogo, Criterio, Fase, Id, IdMedida, RegraCalculada } from "@/catalogo/tipos";
import { PERFIL } from "@perfil";
import { diasEntre, semanaISO, somarDias } from "./data";

export interface ContextoAvaliacao {
  hoje: string; // AAAA-MM-DD
  medidas: Partial<Record<IdMedida, number>>;
  cargas: Partial<Record<Id, { kg: number; reps: number }[]>>;
  treinosPorSemana: Record<string, number>; // semanaISO → sessões concluídas
  datasPorTreino?: Partial<Record<Id, string[]>>; // treino → datas com sessão concluída (critério com `treinos`)
  diasFeitos: Record<Id, string[]>; // itemId → datas marcadas
  declaracoes: Record<Id, string>; // criterioId → data em que declarou
}

/** Maior kg com reps ≥ repsMin; a única conta de "melhor carga" do app. */
export function melhorKg(cargas: { kg: number; reps: number }[] | undefined, repsMin: number): number | null {
  let melhor: number | null = null;
  for (const s of cargas ?? []) {
    if (s.reps >= repsMin && (melhor === null || s.kg > melhor)) melhor = s.kg;
  }
  return melhor;
}

const limitar = (x: number) => Math.min(1, Math.max(0, x));
const EPS = 1e-9;

/** Quanto do caminho partida → alvo já foi andado. `menor` = quanto menor, melhor. */
function caminho(atual: number, partida: number, alvo: number, menor: boolean): number {
  const cumpre = menor ? atual <= alvo + EPS : atual >= alvo - EPS;
  if (cumpre) return 1;
  const total = menor ? partida - alvo : alvo - partida;
  if (total <= 0) return 0;
  return limitar((menor ? partida - atual : atual - partida) / total);
}

function razao(num: number | undefined, den: number | undefined): number | null {
  return num === undefined || den === undefined || den === 0 ? null : num / den;
}

/** Treinos por semana só desses treinos: datas distintas (dois deles no mesmo dia contam 1, como no total). */
function semanasDosTreinos(treinos: Id[], ctx: ContextoAvaliacao): Record<string, number> {
  const datas = new Set(treinos.flatMap((t) => ctx.datasPorTreino?.[t] ?? []));
  const saida: Record<string, number> = {};
  for (const d of datas) saida[semanaISO(d)] = (saida[semanaISO(d)] ?? 0) + 1;
  return saida;
}

/** Conta até `teto` (as semanas pedidas): além disso o progresso já é 1, e o teto
 *  impede laço sem fim se um catálogo inválido trouxer `minimo ≤ 0`. */
function seguidasDeTreino(minimo: number, teto: number, ctx: ContextoAvaliacao, treinos?: Id[]): number {
  const porSemana = treinos ? semanasDosTreinos(treinos, ctx) : ctx.treinosPorSemana;
  let seguidas = 0;
  if ((porSemana[semanaISO(ctx.hoje)] ?? 0) >= minimo) seguidas++; // a atual só soma
  for (let i = 1; seguidas < teto; i++) {
    const n = porSemana[semanaISO(somarDias(ctx.hoje, -7 * i))] ?? 0;
    if (n < minimo) break;
    seguidas++;
  }
  return seguidas;
}

function progressoRegra(r: RegraCalculada, ctx: ContextoAvaliacao): number {
  switch (r.tipo) {
    case "medida-max":
    case "medida-min": {
      const atual = ctx.medidas[r.medida];
      if (atual === undefined) return 0;
      return caminho(atual, PERFIL.partida.medidas[r.medida], r.valor, r.tipo === "medida-max");
    }
    case "razao-max": {
      const atual = razao(ctx.medidas[r.num], ctx.medidas[r.den]);
      if (atual === null) return 0;
      return caminho(atual, PERFIL.partida.medidas[r.num] / PERFIL.partida.medidas[r.den], r.valor, true);
    }
    case "carga-relativa": {
      const peso = ctx.medidas[PERFIL.medidas.pesoCorporal];
      const kg = melhorKg(ctx.cargas[r.exercicio], r.reps);
      if (!peso || kg === null) return 0;
      const alvo = r.fatorPeso * peso;
      return kg >= alvo - EPS ? 1 : limitar(kg / alvo);
    }
    case "treinos-semana":
      return limitar(seguidasDeTreino(r.minimo, r.semanasSeguidas, ctx, r.treinos) / r.semanasSeguidas);
    case "dias-feitos": {
      const todas = ctx.diasFeitos[r.item] ?? [];
      // Folga do dia: enquanto hoje não foi marcado, a janela termina ontem. Sem isso o dia mais
      // antigo sai de manhã e o nível cai até ela marcar (e "sobe" de novo ao marcar).
      const fim = todas.includes(ctx.hoje) ? ctx.hoje : somarDias(ctx.hoje, -1);
      const datas = new Set(
        todas.filter((d) => {
          const atras = diasEntre(d, fim);
          return atras >= 0 && atras < r.janelaDias;
        }),
      );
      return limitar(datas.size / r.dias);
    }
    case "qualquer":
      return r.regras.reduce((m, sub) => Math.max(m, progressoRegra(sub, ctx)), 0);
    default: {
      const _nunca: never = r;
      return _nunca;
    }
  }
}

export function progressoCriterio(c: Criterio, ctx: ContextoAvaliacao): number {
  if (c.tipo === "declarado") return ctx.declaracoes[c.id] ? 1 : 0;
  return c.regra ? progressoRegra(c.regra, ctx) : 0;
}

export function criterioCumprido(c: Criterio, ctx: ContextoAvaliacao): boolean {
  return progressoCriterio(c, ctx) >= 1;
}

/** O nível DISPONÍVEL: 1 + níveis seguidos a partir do 2 com todos os critérios cumpridos. Sem memória (o que vale é o aceito). */
export function nivelAtual(a: Atributo, ctx: ContextoAvaliacao): number {
  let nivel = 1;
  for (const n of [...a.niveis].filter((x) => x.numero >= 2).sort((x, y) => x.numero - y.numero)) {
    if (n.numero !== nivel + 1 || !n.criterios.every((c) => criterioCumprido(c, ctx))) break;
    nivel = n.numero;
  }
  return nivel;
}

/**
 * O nível que vale é o ACEITO (decisão dela, 2026-12-21: o app avisa e ela aceita; nada sobe sozinho). `nivelAtual`
 * vira o nível disponível. Ausente = 1. `agoraNao`: a data (AAAA-MM-DD) do último "Agora não" do aviso de subir;
 * `manter`: a do último "Manter" da pergunta de voltar. Nada desce sozinho: critério que deixou de valer vira pergunta.
 */
export interface EstadoNiveis {
  aceitos: Partial<Record<Id, number>>;
  agoraNao: Partial<Record<Id, string>>;
  manter: Partial<Record<Id, string>>;
}

/** `subir`: nível pronto pra aceitar. `voltar`: o disponível caiu abaixo do aceito; `nivel` é o de baixo (aceito − 1). */
export interface OfertaDeNivel {
  atributo: Atributo;
  nivel: number;
  tipo: "subir" | "voltar";
}

/** O próximo nível pronto pra aceitar (aceito + 1: um por vez, cada um com a sua comemoração), ou null. */
export function nivelPronto(a: Atributo, ctx: ContextoAvaliacao, aceito: number): number | null {
  return nivelAtual(a, ctx) > aceito ? aceito + 1 : null;
}

/** Um abaixo do aceito, quando o disponível caiu abaixo dele (um de cada vez); o 1 nunca volta. */
export function nivelPraVoltar(a: Atributo, ctx: ContextoAvaliacao, aceito: number): number | null {
  return aceito > 1 && nivelAtual(a, ctx) < aceito ? aceito - 1 : null;
}

/** O "Agora não" de `em` ainda silencia em `hoje`? Vale `dias` dias contando o do toque; data no futuro não silencia. */
export function silenciadoAte(em: string | undefined, hoje: string, dias: number): boolean {
  if (em === undefined) return false;
  const passados = diasEntre(em, hoje);
  return passados >= 0 && passados < dias;
}

/**
 * O primeiro atributo (na ordem dada) com pergunta: subir (nível pronto, sem "Agora não" valendo) ou voltar (critério
 * deixou de valer, sem "Manter" valendo). Os dois silêncios usam os mesmos dias e são independentes.
 */
export function ofertaDeNivel(
  atributos: Atributo[], ctx: ContextoAvaliacao, estado: EstadoNiveis, dias: number = PERFIL.metas.nivelAgoraNaoDias,
): OfertaDeNivel | null {
  for (const a of atributos) {
    const aceito = estado.aceitos[a.id] ?? 1;
    const subir = nivelPronto(a, ctx, aceito);
    if (subir !== null && !silenciadoAte(estado.agoraNao[a.id], ctx.hoje, dias)) return { atributo: a, nivel: subir, tipo: "subir" };
    const voltar = nivelPraVoltar(a, ctx, aceito);
    if (voltar !== null && !silenciadoAte(estado.manter[a.id], ctx.hoje, dias)) return { atributo: a, nivel: voltar, tipo: "voltar" };
  }
  return null;
}

export function progressoFase(f: Fase, ctx: ContextoAvaliacao): number {
  if (f.criteriosSaida.length === 0) return 1;
  return f.criteriosSaida.reduce((s, c) => s + progressoCriterio(c, ctx), 0) / f.criteriosSaida.length;
}

export function faseSeguinte(c: Catalogo, faseId: Id): Fase | null {
  const i = c.fases.findIndex((f) => f.id === faseId);
  return i >= 0 ? (c.fases[i + 1] ?? null) : null;
}

const numero = (x: number) => String(Number(x.toFixed(1))).replace(".", ",");
/** Só a 1ª letra: as descrições começam com palavra comum ("Medida da…"), nunca com sigla. */
const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

type RegraMedida = Extract<RegraCalculada, { tipo: "medida-max" | "medida-min" }>;
const ehMedida = (r: RegraCalculada | undefined): r is RegraMedida =>
  r?.tipo === "medida-max" || r?.tipo === "medida-min";

export function linhaMeta(f: Fase, ctx: ContextoAvaliacao): string {
  const primeiro = f.criteriosSaida[0];
  if (!primeiro) return "";
  const c = f.criteriosSaida.find((x) => ehMedida(x.regra));
  if (!c || !ehMedida(c.regra)) return `Meta: ${primeiro.descricao}`;
  const medida = c.regra.medida;
  const atual = ctx.medidas[medida];
  const base = `Meta: ${minuscula(c.descricao)}`;
  if (atual === undefined) return base;
  return `${base} · hoje ${numero(atual)} ${PERFIL.medidas.unidade[medida]}`;
}
