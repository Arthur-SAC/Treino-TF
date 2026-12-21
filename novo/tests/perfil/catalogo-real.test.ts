import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CATALOGO } from "@/catalogo";
import { EXPOE, METAS_FASE, PARTIDA, PERFIL } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo/validar";
import type { Criterio, Fase, RegraCalculada } from "@/catalogo/tipos";
import { ICONES } from "@/ui/icones";
import { nivelAtual, progressoFase } from "@/rotina/niveis";
import { itensDoDia } from "@/rotina/do-dia";
import { ANCORA_PADRAO, varianteFimDeSemana } from "@/rotina/fim-de-semana";
import { semanaISO } from "@/rotina/data";
import { TEXTO_CANAL, TEXTO_TESTE, TEXTOS_LEMBRETE } from "@/nativo/textos";
import { FATIAS } from "@/perfil/conteudo/index";
import { HA_PROIBIDOS, quantosProibidos } from "./proibidos";

/** Todo arquivo de `dir`, com as subpastas (a guarda de número e a de dado pessoal não podem perder fatia nova). */
function listar(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? listar(join(dir, e.name)) : [join(dir, e.name)]));
}
const PERFIL_SRC = join(__dirname, "../../src/perfil");
/** O conteúdo dela: perfil/conteudo.ts e tudo de perfil/conteudo/, com recursão. */
const arquivosDoConteudo = () => [join(PERFIL_SRC, "conteudo.ts"), ...listar(join(PERFIL_SRC, "conteudo"))];
/** Relativo a perfil/, pra a mensagem de falha dizer o arquivo (nunca o texto). */
const rel = (f: string) => f.slice(PERFIL_SRC.length + 1).replaceAll("\\", "/");

const fase = (id: string): Fase => CATALOGO.fases.find((f) => f.id === id) as Fase;
const criterios = (): Criterio[] => [
  ...CATALOGO.fases.flatMap((f) => f.criteriosSaida),
  ...CATALOGO.atributos.flatMap((a) => a.niveis.flatMap((n) => n.criterios)),
];
const regra = (id: string): RegraCalculada | undefined => criterios().find((c) => c.id === id)?.regra;

/** Passo que cita um tempo de 5 s ou mais é cronômetro e precisa de `esperas`; abaixo disso ela conta de cabeça. */
function pedeEspera(passo: string): boolean {
  return [...passo.matchAll(/(\d+)\s*(min|minutos?|s|segundos?)(?!\p{L})/giu)].some((m) => {
    const segundos = Number(m[1]) * (/^min/i.test(m[2]) ? 60 : 1);
    return segundos >= 5;
  });
}

describe("catálogo real", () => {
  it("é válido: validarCatalogo e validarPerfil (órfã, títulos, esperas, expoe, objetivo por fase, cardápio, lembretes) vazios", () => {
    expect(validarCatalogo(CATALOGO)).toEqual([]);
    expect(validarPerfil(PERFIL)).toEqual([]);
  });

  it("6 fases na ordem", () =>
    expect(CATALOGO.fases.map((f) => f.id)).toEqual(["fundacao", "construcao", "preparacao", "adaptacao", "forma", "manutencao"]));

  // A voz entra já na Fundação (decisão dela, 2026-12-21): eram 19, sem a voz.
  it("22 atributos; fundação tem 20 (sem peito e dança) e as demais fases 22", () => {
    expect(CATALOGO.atributos).toHaveLength(22);
    expect(fase("fundacao").atributos).toHaveLength(20);
    for (const id of ["construcao", "preparacao", "adaptacao", "forma", "manutencao"]) expect(fase(id).atributos).toHaveLength(22);
    expect(fase("construcao").atributos).toEqual(expect.arrayContaining(["peito", "danca", "voz"]));
    expect(fase("fundacao").atributos).toContain("voz");
    const todos = new Set(CATALOGO.fases.flatMap((f) => f.atributos));
    for (const a of CATALOGO.atributos) expect(todos.has(a.id), a.id).toBe(true);
  });

  it("a última fase não tem critério de saída e as outras têm", () => {
    expect(fase("manutencao").criteriosSaida).toEqual([]);
    for (const f of CATALOGO.fases.slice(0, -1)) expect(f.criteriosSaida.length, f.id).toBeGreaterThan(0);
  });

  it("todo atributo tem ícone", () => {
    for (const a of CATALOGO.atributos) expect(ICONES[`atributo:${a.id}`], a.id).toBeTruthy();
  });

  it("todo nível 1 se chama Partida e os níveis de cada atributo são seguidos", () => {
    for (const a of CATALOGO.atributos) {
      expect(a.niveis[0].nome).toBe("Partida");
      expect(a.niveis.length, a.id).toBeGreaterThanOrEqual(2);
    }
  });

  it("na partida, fundação está em 0 e todo atributo em Nv 1", () => {
    const ctx = { hoje: "2026-12-16", medidas: PARTIDA.medidas, cargas: {}, treinosPorSemana: {}, diasFeitos: {}, declaracoes: {} };
    expect(progressoFase(fase("fundacao"), ctx)).toBe(0);
    for (const a of CATALOGO.atributos) expect(nivelAtual(a, ctx), a.id).toBe(1);
  });

  it("critérios da fundação e da construção leem de METAS_FASE", () => {
    expect(regra("saida-f1-cintura")).toEqual({ tipo: "medida-max", medida: "cinturaFina", valor: METAS_FASE.fundacao.cinturaFinaMax });
    expect(regra("saida-f1-peso")).toEqual({ tipo: "medida-max", medida: "peso", valor: METAS_FASE.fundacao.pesoMax });
    expect(regra("saida-f1-treinos")).toEqual({ tipo: "treinos-semana", minimo: METAS_FASE.fundacao.treinosMinSemana, semanasSeguidas: METAS_FASE.fundacao.semanasSeguidas });
    expect(regra("saida-f2-quadril")).toEqual({ tipo: "medida-min", medida: "quadril", valor: METAS_FASE.construcao.quadrilMin });
    expect(regra("saida-f2-razao")).toEqual({ tipo: "razao-max", num: "cinturaFina", den: "quadril", valor: METAS_FASE.construcao.razaoCinturaQuadrilMax });
  });

  it("descrição de critério calculado segue o molde", () => {
    const d = (id: string) => criterios().find((c) => c.id === id)?.descricao;
    expect(d("saida-f1-cintura")).toBe("Cintura fina até 88 cm");
    expect(d("saida-f1-peso")).toBe("Peso até 87 kg");
    expect(d("saida-f1-treinos")).toBe("8 semanas seguidas com 4 treinos");
    expect(d("saida-f2-razao")).toBe("Cintura ÷ quadril até 0,77");
    expect(d("inferior-n2-carga")).toBe("Hip thrust: 0,5× o peso na máquina ou 0,5× com barra, por 8 repetições");
    expect(d("caes-n2")).toBe("24 de 28 dias feitos");
  });

  it("nenhum número-alvo literal no conteúdo", () => {
    const arquivos = arquivosDoConteudo();
    expect(arquivos.length).toBeGreaterThan(20);
    for (const f of arquivos) {
      expect(readFileSync(f, "utf8"), rel(f)).not.toMatch(/valor:\s*\d|fatorPeso:\s*\d|minimo:\s*\d|\b\d{2,3}\s*(cm|kg)\b/);
    }
  });

  it("cada período tem item em dia útil; sexta sem luz-apagada; sábado com A e B", () => {
    for (const p of ["antes-trabalho", "no-trabalho", "depois-trabalho", "antes-dormir"]) {
      expect(CATALOGO.itens.some((i) => i.periodo === p && i.dias.includes(1)), p).toBe(true);
    }
    const sexta = CATALOGO.itens.filter((i) => i.dias.includes(5)).map((i) => i.id);
    for (const id of ["luz-apagada", "pc-desligado", "leitura"]) expect(sexta).not.toContain(id);
    const sabado = CATALOGO.itens.filter((i) => i.dias.includes(6));
    expect(sabado.some((i) => i.variante === "A")).toBe(true);
    expect(sabado.some((i) => i.variante === "B")).toBe(true);
  });

  it("todo item tem instrução com os campos obrigatórios preenchidos", () => {
    for (const i of CATALOGO.itens) {
      const ins = CATALOGO.instrucoes[i.instrucao];
      expect(ins, i.id).toBeDefined();
      for (const k of ["praQueServe", "quanto", "praRenderMais", "comoSaberSeEstaCerto"] as const) expect(ins[k].trim(), `${i.id}.${k}`).not.toBe("");
      expect(ins.errosComuns.length, i.id).toBeGreaterThan(0);
      expect(ins.adaptar.maisFacil && ins.adaptar.maisDificil, i.id).toBeTruthy();
    }
  });

  it("minutos do resumo aparecem no 'quanto' da instrução", () => {
    for (const i of CATALOGO.itens) {
      const m = i.resumo.match(/(\d+(?: a \d+)?) min/);
      if (m) expect(CATALOGO.instrucoes[i.instrucao].quanto, i.id).toContain(`${m[1]} min`);
    }
  });

  it("mobilidade de quadril: 4 min (borboleta, 90/90 dos dois lados e adutor), com espera em cada passo", () => {
    const item = CATALOGO.itens.find((i) => i.id === "mobilidade-quadril");
    expect(item?.resumo).toBe("4 min · borboleta, 90/90 e adutor");
    const esperas = CATALOGO.instrucoes["mobilidade-quadril"].esperas ?? [];
    expect(esperas.map((e) => e.segundos)).toEqual([60, 60, 60, 60]);
  });

  it("pausa curta de execução (< 5 s) não pede cronômetro; tempo de 5 s pra cima pede", () => {
    expect(pedeEspera("Segure 2 s no topo.")).toBe(false);
    expect(pedeEspera("Pausa de 4 segundos lá em cima.")).toBe(false);
    expect(pedeEspera("Sem tempo nenhum.")).toBe(false);
    expect(pedeEspera("Faça 5 séries.")).toBe(false);
    expect(pedeEspera("Repita por 5 semanas.")).toBe(false);
    expect(pedeEspera("Segure 5 s.")).toBe(true);
    expect(pedeEspera("Fique 30 segundos.")).toBe(true);
    expect(pedeEspera("Pausa de 2 s e depois 1 minuto parada.")).toBe(true);
    expect(pedeEspera("1 min de cada lado.")).toBe(true);
  });

  it("toda instrução com passo que cita tempo de 5 s ou mais tem esperas nesse passo", () => {
    for (const [id, ins] of Object.entries(CATALOGO.instrucoes)) {
      ins.passos.forEach((p, n) => {
        if (pedeEspera(p)) {
          expect(ins.esperas?.some((e) => e.passo === n), `${id} passo ${n}`).toBe(true);
        }
      });
      for (const e of ins.esperas ?? []) {
        expect(e.passo).toBeGreaterThanOrEqual(0);
        expect(e.passo).toBeLessThan(ins.passos.length);
        expect(Number.isInteger(e.segundos) && e.segundos >= 5 && e.segundos <= 3600).toBe(true);
      }
    }
  });

  it("nenhuma instrução de comida sugere comer menos", () => {
    const RUIM = /porç(ão|ões) menor|divid(a|ir) a porção|pul(e|ar) (a )?refeição|coma menos|cort(e|ar)/i;
    const comida = new Set(CATALOGO.itens.filter((i) => i.atributo === "comida").map((i) => i.id));
    expect(comida.size).toBeGreaterThan(0);
    for (const id of comida) {
      expect(CATALOGO.instrucoes[id], id).toBeDefined();
      expect(JSON.stringify(CATALOGO.instrucoes[id]), id).not.toMatch(RUIM);
    }
  });

  it("pc-desligado não crava hora no resumo", () => {
    expect(CATALOGO.itens.find((i) => i.id === "pc-desligado")?.resumo).not.toMatch(/\d{1,2}[:h]\d*/);
  });

  // ─── Task 25: validação final ─────────────────────────────────────────────

  it("não sobrou fatia provisória", () => {
    expect(Object.keys(FATIAS)).not.toContain("provisorio");
    expect(arquivosDoConteudo().map(rel)).not.toContain("conteudo/provisorio.ts");
  });

  it("toda fase tem treino e cardápio; os itens treino-* abrem só os treinos dela; Adaptação, Forma e Manutenção com revisarAoChegar", () => {
    const treinoDoItem = new Map(CATALOGO.itens.flatMap((i) => (i.alvo?.tipo === "treino" ? [[i.id, i.alvo.treino] as const] : [])));
    for (const f of CATALOGO.fases) {
      const treinos = CATALOGO.treinos.filter((t) => t.fase === f.id).map((t) => t.id);
      expect(treinos.length, f.id).toBeGreaterThan(0);
      const abertos = f.itens.filter((id) => treinoDoItem.has(id)).map((id) => treinoDoItem.get(id));
      expect(abertos.sort(), f.id).toEqual([...treinos].sort());
      expect(f.itens.filter((id) => id.startsWith("treino-")).length, f.id).toBe(treinos.length);
      expect(CATALOGO.cardapios.some((k) => k.fase === f.id), f.id).toBe(true);
    }
    const revisar = CATALOGO.fases.filter((f) => f.revisarAoChegar).map((f) => f.id);
    expect(revisar).toEqual(["adaptacao", "forma", "manutencao"]);
  });

  it("toda fase tem item cobrado nos 4 períodos de seg a qui", () => {
    for (const f of CATALOGO.fases) {
      for (let d = 1; d <= 4; d++) {
        const dia = itensDoDia(CATALOGO, f.id, new Date(2026, 11, 13 + d)); // 14/12/2026 é segunda
        for (const p of PERFIL.periodos.ids) {
          expect(dia[p].filter((i) => !i.opcional).length, `${f.id} dia ${d} ${p}`).toBeGreaterThan(0);
        }
      }
    }
  });

  it("todo atributo ativo da Fundação tem ≥ 1 item ou ≥ 1 guia", () => {
    const fundacao = fase("fundacao");
    const comItem = new Set(CATALOGO.itens.filter((i) => fundacao.itens.includes(i.id)).map((i) => i.atributo));
    for (const id of fundacao.atributos) {
      const a = CATALOGO.atributos.find((x) => x.id === id)!;
      expect(comItem.has(id) || (a.guias?.length ?? 0) > 0, id).toBe(true);
    }
  });

  it("todo guia, toda posição e toda instrução de produto têm título (abrem em /guia/:id)", () => {
    const ids = [
      ...CATALOGO.atributos.flatMap((a) => a.guias ?? []),
      ...(PERFIL.posicoes?.ordem ?? []),
      ...CATALOGO.produtos.flatMap((p) => (p.instrucao ? [p.instrucao] : [])),
    ];
    expect(ids.length).toBeGreaterThan(20);
    for (const id of ids) expect(CATALOGO.instrucoes[id]?.titulo?.trim(), id).toBeTruthy();
  });

  it("toda instrução com vídeo tem conferidoPor 'ela' e conferidoEm ≤ hoje", () => {
    // Na E6 nenhuma tem vídeo: a guarda fica pronta pra rodada de vídeo.
    const hoje = new Date().toISOString().slice(0, 10);
    for (const [id, ins] of Object.entries(CATALOGO.instrucoes)) {
      if (!ins.video) continue;
      expect(ins.video.conferidoPor, id).toBe("ela");
      expect(/^\d{4}-\d{2}-\d{2}$/.test(ins.video.conferidoEm) && ins.video.conferidoEm <= hoje, id).toBe(true);
    }
  });

  it("nenhum rótulo visível de todo o catálogo, do perfil e das notificações expõe (varredura independente do validar)", () => {
    const c = CATALOGO;
    const rotulos: { id: string; texto: string }[] = [];
    const add = (id: string, texto: string | undefined) => {
      if (texto !== undefined) rotulos.push({ id, texto });
    };
    for (const f of c.fases) {
      add(`fase:${f.id}.nome`, f.nome);
      add(`fase:${f.id}.descricao`, f.descricao);
      for (const k of f.criteriosSaida) add(`criterio:${k.id}`, k.descricao);
    }
    for (const a of c.atributos) {
      add(`atributo:${a.id}.nome`, a.nome);
      for (const n of a.niveis) {
        add(`nivel:${a.id}.${n.numero}`, n.nome);
        for (const k of n.criterios) add(`criterio:${k.id}`, k.descricao);
      }
    }
    for (const i of c.itens) {
      add(`item:${i.id}.nome`, i.nome);
      add(`item:${i.id}.resumo`, i.resumo);
    }
    for (const e of c.exercicios) add(`exercicio:${e.id}`, e.nome);
    for (const t of c.treinos) add(`treino:${t.id}`, t.nome);
    for (const m of c.medidas) add(`medida:${m.id}`, m.nome);
    for (const p of c.produtos) add(`produto:${p.id}`, p.nome);
    for (const r of c.receitas) add(`receita:${r.id}`, r.nome);
    for (const a of c.areas) {
      add(`area:${a.id}.nome`, a.nome);
      add(`area:${a.id}.resumo`, a.resumo);
    }
    for (const m of c.murais) {
      add(`mural:${m.id}`, m.nome);
      for (const p of m.pinos) {
        add(`pino:${p.id}.titulo`, p.titulo);
        add(`pino:${p.id}.nota`, p.nota);
      }
    }
    for (const [id, ins] of Object.entries(c.instrucoes)) add(`instrucao:${id}.titulo`, ins.titulo);
    // Do perfil: o que as telas mostram fora do catálogo.
    for (const [k, v] of Object.entries(PERFIL.textos)) add(`textos.${k}`, v);
    for (const [k, v] of Object.entries(PERFIL.academias.nomes)) add(`academia:${k}`, v);
    for (const [k, v] of Object.entries(PERFIL.periodos.rotulos.util)) add(`periodo:util.${k}`, v);
    for (const [k, v] of Object.entries(PERFIL.periodos.rotulos.fimDeSemana)) add(`periodo:fds.${k}`, v);
    add("progresso.destaque", PERFIL.progresso.destaque.rotulo);
    add("progresso.razao", PERFIL.progresso.razao.rotulo);
    PERFIL.progresso.resumo.forEach((r, n) => add(`progresso.resumo.${n}`, r.rotulo));
    add("marca.nome", PERFIL.marca.nome);
    add("marca.titulo", PERFIL.marca.titulo);
    add("marca.descricao", PERFIL.marca.descricao);
    // Notificação: os textos do motor (com o que o perfil põe dentro deles) e os títulos e corpos que vêm do catálogo
    // (nome e resumo do item, nome do treino e título da posição, já varridos acima).
    const posicoes = (PERFIL.posicoes?.ordem ?? []).map((id) => c.instrucoes[id]?.titulo ?? "");
    const deitar = PERFIL.metas.sonoRampa?.alvo ?? "22:00";
    add("notificacao:pausa.titulo", TEXTOS_LEMBRETE.pausa.titulo);
    add("notificacao:pausa.semPosicao", TEXTOS_LEMBRETE.pausa.semPosicao);
    posicoes.forEach((t, n) => add(`notificacao:pausa.corpo.${n}`, TEXTOS_LEMBRETE.pausa.corpo(t)));
    add("notificacao:treino.titulo", TEXTOS_LEMBRETE.treino.titulo);
    add("notificacao:pc.corpo", TEXTOS_LEMBRETE.pc.corpo(deitar));
    add("notificacao:ler.corpo", TEXTOS_LEMBRETE.ler.corpo(deitar));
    add("notificacao:medir.pesagem", TEXTOS_LEMBRETE.medir.titulo.pesagem);
    add("notificacao:medir.completo", TEXTOS_LEMBRETE.medir.titulo.completo);
    add("notificacao:medir.corpo", TEXTOS_LEMBRETE.medir.corpo);
    add("notificacao:teste.titulo", TEXTO_TESTE.titulo);
    add("notificacao:teste.corpo", TEXTO_TESTE.corpo);
    add("notificacao:canal.nome", TEXTO_CANAL.nome);
    add("notificacao:canal.descricao", TEXTO_CANAL.descricao);

    expect(rotulos.length).toBeGreaterThan(500);
    expect(rotulos.filter((r) => !r.texto.trim() && !r.id.startsWith("pino:")).map((r) => r.id)).toEqual([]);
    // O EXPOE final dela, mais o nome de quem divide a casa (o rótulo nunca cita a parceira).
    const ruim = (t: string) => EXPOE.test(t) || /noiva|juntas|parceira|namorada|esposa/i.test(t);
    expect(rotulos.filter((r) => ruim(r.texto)).map((r) => r.id)).toEqual([]);
  });

  describe("nenhum dado pessoal no conteúdo (G19)", () => {
    // Padrões sem termo nenhum: rodam sempre, inclusive no CI. A falha mostra só o arquivo e o nome do padrão. Valor
    // dela nenhum entra aqui: o que é dela só chega por REVISAO_PROIBIDOS.
    const PADROES: Record<string, RegExp> = {
      "telefone com DDD": /\(\d{2}\)\s?\d{4,5}-?\d{4}/,
      // Um intervalo de anos ("2024-2025") não é telefone.
      "telefone com hífen": /(?<![\d.,/])(?!(?:19|20)\d{2}-(?:19|20)\d{2}(?!\d))\d{4,5}-\d{4}(?![\d-])/,
      "CPF": /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/,
      "CEP": /\b\d{5}-\d{3}\b/,
      "e-mail": /[\w.+-]+@[\w-]+\.[a-z]{2,}/i,
    };
    // Finanças ensinam o método, nunca os números de ninguém: nenhum valor em reais de 4 dígitos ou mais ali.
    const DINHEIRO_ALTO = /R\$\s?(?:\d{1,3}(?:\.\d{3})+|\d{4,})/;
    const ehFinancas = (f: string) => /(^|\/)financas[^/]*$/.test(rel(f));

    it("nenhum padrão de dado pessoal (telefone, CPF, CEP, e-mail) em perfil/conteudo", () => {
      const achados: string[] = [];
      for (const f of arquivosDoConteudo()) {
        const fonte = readFileSync(f, "utf8");
        for (const [nome, r] of Object.entries(PADROES)) if (r.test(fonte)) achados.push(`${rel(f)}: ${nome}`);
      }
      expect(achados).toEqual([]);
    });

    it("finanças sem valor em reais de 4 dígitos ou mais", () => {
      const fin = arquivosDoConteudo().filter(ehFinancas);
      expect(fin.length).toBeGreaterThan(0);
      expect(fin.filter((f) => DINHEIRO_ALTO.test(readFileSync(f, "utf8"))).map(rel)).toEqual([]);
    });

    it("os padrões pegam o que devem (a varredura não é vazia)", () => {
      expect(PADROES["telefone com DDD"].test("(11) 91234-5678")).toBe(true);
      expect(PADROES["telefone com hífen"].test("ligue 3214-5678")).toBe(true);
      expect(PADROES["telefone com hífen"].test("ligue 99123-4567")).toBe(true);
      expect(PADROES["telefone com hífen"].test("estudos de 2024-2025")).toBe(false);
      expect(PADROES["telefone com hífen"].test("de 1998-2003")).toBe(false);
      expect(DINHEIRO_ALTO.test("R$ 4.000")).toBe(true);
      expect(DINHEIRO_ALTO.test("R$12000")).toBe(true);
      expect(DINHEIRO_ALTO.test("R$ 100")).toBe(false);
      expect(DINHEIRO_ALTO.test("R$ 250,00")).toBe(false);
    });

    it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS em perfil/conteudo, nem no catálogo montado", () => {
      const arquivos = arquivosDoConteudo().filter((f) => quantosProibidos(readFileSync(f, "utf8")) > 0).map(rel);
      expect(arquivos).toEqual([]);
      expect(quantosProibidos(JSON.stringify(CATALOGO))).toBe(0);
    });
  });

  it("o fim de semana A e B e a sexta livre aparecem no Início na data certa", () => {
    const ids = (d: Date) => {
      const sem = semanaISO(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
      const v = d.getDay() === 0 || d.getDay() === 6 ? varianteFimDeSemana(sem, ANCORA_PADRAO) : undefined;
      return { v, ids: Object.values(itensDoDia(CATALOGO, "fundacao", d, v)).flat().map((i) => i.id) };
    };
    const sabadoA = ids(new Date(2026, 11, 19));
    const sabadoB = ids(new Date(2026, 11, 26));
    const sexta = ids(new Date(2026, 11, 18));
    expect([sabadoA.v, sabadoB.v]).toEqual(["A", "B"]);
    expect(sabadoA.ids).toEqual(expect.arrayContaining(["mesa-rpg", "lanche-mesa", "jantar-fds"]));
    // as pernas são no domingo do A (lote 4: fora da noite de sábado, pelo teto de 30 min)
    expect(ids(new Date(2026, 11, 20)).ids).toContain("depilar-pernas");
    expect(ids(new Date(2026, 11, 27)).ids).not.toContain("depilar-pernas");
    for (const id of ["cozinhar", "sobremesa"]) expect(sabadoA.ids).not.toContain(id);
    expect(sabadoB.ids).toEqual(expect.arrayContaining(["cozinhar", "sobremesa"]));
    for (const id of ["mesa-rpg", "lanche-mesa", "jantar-fds", "depilar-pernas"]) expect(sabadoB.ids).not.toContain(id);
    // Sexta: noite livre (sem jantar, sem PC desligado, luz apagada e leitura) e o lanche antes do treino.
    for (const id of ["jantar", "pc-desligado", "luz-apagada", "leitura"]) expect(sexta.ids).not.toContain(id);
    expect(sexta.ids).toContain("lanche-pre");
  });
});
