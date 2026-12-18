import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { CATALOGO } from "@/catalogo";
import { expoe, METAS_FASE, PARTIDA, PERFIL } from "@perfil";
import { validarPerfil } from "@/catalogo/validar";
import type { Criterio, Fase, RegraCalculada } from "@/catalogo/tipos";
import { ICONES } from "@/ui/icones";
import { nivelAtual, progressoFase } from "@/rotina/niveis";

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
  it("é válido", () => expect(validarPerfil(PERFIL)).toEqual([]));

  it("6 fases na ordem", () =>
    expect(CATALOGO.fases.map((f) => f.id)).toEqual(["fundacao", "construcao", "preparacao", "adaptacao", "forma", "manutencao"]));

  it("22 atributos; fundação tem 19 e as demais fases 22", () => {
    expect(CATALOGO.atributos).toHaveLength(22);
    expect(fase("fundacao").atributos).toHaveLength(19);
    for (const id of ["construcao", "preparacao", "adaptacao", "forma", "manutencao"]) expect(fase(id).atributos).toHaveLength(22);
    expect(fase("construcao").atributos).toEqual(expect.arrayContaining(["peito", "danca", "voz"]));
    expect(fase("fundacao").atributos).not.toContain("voz");
    const todos = new Set(CATALOGO.fases.flatMap((f) => f.atributos));
    for (const a of CATALOGO.atributos) expect(todos.has(a.id), a.id).toBe(true);
  });

  it("a última fase não tem critério de saída e as outras têm", () => {
    expect(fase("manutencao").criteriosSaida).toEqual([]);
    for (const f of CATALOGO.fases.slice(0, -1)) expect(f.criteriosSaida.length, f.id).toBeGreaterThan(0);
  });

  it("nenhum rótulo visível cita tratamento, coleta ou parceira", () => {
    const visiveis = [
      ...CATALOGO.fases.flatMap((f) => [f.nome, f.descricao, ...f.criteriosSaida.map((c) => c.descricao)]),
      ...CATALOGO.atributos.flatMap((a) => [a.nome, ...a.niveis.flatMap((n) => [n.nome, ...n.criterios.map((c) => c.descricao)])]),
      ...CATALOGO.itens.flatMap((i) => [i.nome, i.resumo]),
    ];
    for (const t of visiveis) expect(expoe(t) || /noiva|juntas/i.test(t), t).toBe(false);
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
    expect(d("pele-n2")).toBe("24 de 28 dias feitos");
  });

  it("nenhum número-alvo literal no conteúdo", () => {
    const dir = join(__dirname, "../../src/perfil");
    const arquivos = [join(dir, "conteudo.ts"), ...readdirSync(join(dir, "conteudo")).map((f) => join(dir, "conteudo", f))];
    const fonte = arquivos.map((f) => readFileSync(f, "utf8")).join("\n");
    expect(fonte).not.toMatch(/valor:\s*\d|fatorPeso:\s*\d|minimo:\s*\d|\b\d{2,3}\s*(cm|kg)\b/);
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

  it("mobilidade de quadril: 5 a 8 min, com espera em cada passo cronometrado", () => {
    const item = CATALOGO.itens.find((i) => i.id === "mobilidade-quadril");
    expect(item?.resumo).toBe("5 a 8 min · borboleta + 90/90");
    const esperas = CATALOGO.instrucoes["mobilidade-quadril"].esperas ?? [];
    expect(esperas.map((e) => e.segundos)).toEqual([60, 60, 60]);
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
});
