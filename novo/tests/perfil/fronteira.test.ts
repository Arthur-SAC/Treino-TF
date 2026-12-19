import { readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { PERFIL } from "@perfil";
import {
  RAIZ, arquivosDeTesteDoMotor, arquivosDoMotor, classesDeCorCitadas, idsCitados, idsDoPerfil, importsProibidos, nomesCitados,
} from "./varredura";

// Cor hex de 3, 4, 6 ou 8 dígitos (#rgb, #rgba, #rrggbb, #rrggbbaa).
const HEX = /#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3,4})\b/;

// Ids de mentira: os auto-testes não dependem do perfil.
const S = new Set(["academia-1", "gingado", "abdutora", "peso", "inferior-a", "cobre", "academia"]);

describe("varredura (auto-testes)", () => {
  it("acha id em string, segmento, chave, propriedade e rota", () => {
    expect(idsCitados('const a = "academia-1";', S)).toEqual(["academia-1"]);
    expect(idsCitados('lerEstado("nivel:gingado")', S)).toEqual(["gingado"]);
    expect(idsCitados("const v = { abdutora: 1 };", S)).toEqual(["abdutora"]);
    expect(idsCitados("const k = ctx.medidas.peso;", S)).toEqual(["peso"]);
    expect(idsCitados('navigate("/treino/inferior-a")', S)).toEqual(["inferior-a"]);
  });

  it("não acusa frase, caminho de import, comentário nem vocabulário do motor", () => {
    expect(idsCitados('const t = "Treino na academia-1 hoje";', S)).toEqual([]); // frase com espaço
    expect(idsCitados('import { x } from "../cobre/y";', S)).toEqual([]); // caminho de import
    expect(idsCitados('vi.mock("@x/cobre", () => ({}));', S)).toEqual([]); // caminho de módulo do Vitest (Task 23)
    expect(idsCitados('const m = await import("../cobre/y");', S)).toEqual([]); // import dinâmico
    expect(idsCitados("// a onda é cobre", S)).toEqual([]); // comentário
    expect(idsCitados('gravarEstado("academia", a)', S)).toEqual([]); // vocabulário do motor
  });

  it("acha id em camelCase dentro de string e template com maiúscula (revisão final, I1)", () => {
    const M = new Set(["cinturaFina", "sobBusto", "inferior-a", "gingado"]);
    expect(idsCitados('lerMedida("cinturaFina")', M)).toEqual(["cinturaFina"]);
    expect(idsCitados('const v = x["sobBusto"];', M)).toEqual(["sobBusto"]);
    expect(idsCitados('const o = { "cinturaFina": 1 };', M)).toEqual(["cinturaFina"]);
    expect(idsCitados("navigate(`/item/${a}/Gingado-${b}/inferior-a`)", M)).toEqual(["inferior-a"]);
    expect(idsCitados('lerEstado("medida:sobBusto")', M)).toEqual(["sobBusto"]);
  });

  it("frase com espaço e nome com maiúscula não são id (revisão final, I1)", () => {
    const M = new Set(["cinturaFina", "academia-1", "fundacao", "gingado"]);
    expect(idsCitados('const t = "Medir a cinturaFina de manhã";', M)).toEqual([]);
    expect(idsCitados('expect(getByText("Academia 1")).toBeTruthy();', M)).toEqual([]);
    expect(idsCitados('const f = "Fundação";', M)).toEqual([]);
    expect(idsCitados("const t = `Na ${nome}: gingado leve`;", M)).toEqual([]);
  });

  it("não lê dentro de texto, mas lê a expressão do template (P5)", () => {
    expect(idsCitados('t("Antes do trabalho: ok")', new Set(["trabalho"]))).toEqual([]);
    expect(idsCitados("`${ctx.medidas.peso}`", S)).toEqual(["peso"]);
  });

  it("não se perde com regex, aspas dentro de template e comentário de bloco", () => {
    expect(idsCitados('const r = /["\']/; const a = "academia-1";', S)).toEqual(["academia-1"]);
    expect(idsCitados('/* "academia-1" */ const x = `a ${"peso"} b`;', S)).toEqual(["peso"]);
    expect(idsCitados('const u = "http://x"; const a = "academia-1";', S)).toEqual(["academia-1"]);
  });

  it("acha cor de atributo em classe (P6)", () => {
    expect(idsCitados('<p className="text-sm text-atributo-cobre">', S)).toEqual(["cobre"]);
    expect(idsCitados("className={`${LINK} -ml-1 hover:text-atributo-cobre/50`}", S)).toEqual(["cobre"]);
    expect(idsCitados('<p className="text-sm text-acao">', S)).toEqual([]);
    expect(classesDeCorCitadas('const c = "mt-2 text-atributo-cobre";', S)).toEqual(["cobre"]);
  });

  it("cor de atributo classe por classe, com variante e opacidade (revisão)", () => {
    const T = new Set(["cobre", "tijolo"]);
    expect(classesDeCorCitadas('<i className="[&>svg]:h-4 text-atributo-cobre">', T)).toEqual(["cobre"]);
    expect(classesDeCorCitadas('const c = "bg-atributo-tijolo/[0.5]";', T)).toEqual(["tijolo"]);
    expect(classesDeCorCitadas('const c = "md:hover:!border-atributo-cobre/50 p-2";', T)).toEqual(["cobre"]);
    expect(classesDeCorCitadas('const t = "Seu atributo cobre o dia: tijolo por tijolo.";', T)).toEqual([]);
    expect(classesDeCorCitadas('const t = "Atributo-cobre";', T)).toEqual([]);
  });

  it("hex de 3, 4, 6 e 8 dígitos (revisão)", () => {
    for (const h of ["#fff", "#FFF8", "#F6F0E8", "#B3122A80"]) expect(HEX.test(`c = "${h}";`), h).toBe(true);
    for (const t of ["#12345", "#1234567", "#xyz", "#F6F0E8Z", "item #1x"]) expect(HEX.test(t), t).toBe(false);
  });

  it("nome visível, com comentário", () => {
    expect(nomesCitados("// nada de Academia aqui", ["Academia"])).toEqual(["Academia"]);
    expect(nomesCitados("const a = AcademiaX;", ["Academia"])).toEqual([]);
    expect(nomesCitados("// a Fundação", ["Fundação"])).toEqual(["Fundação"]);
  });

  it("imports pra dentro do perfil (P2)", () => {
    expect(importsProibidos('import { X } from "../perfil/conteudo";', "novo/src/telas/x.tsx")).toHaveLength(1);
    expect(importsProibidos('import { X } from "@/perfil/conteudo";', "novo/src/telas/x.tsx")).toHaveLength(1);
    expect(importsProibidos('import { X } from "@perfil/conteudo";', "novo/src/telas/x.tsx")).toHaveLength(1);
    expect(importsProibidos('import { PERFIL, METAS_FASE } from "@perfil";', "novo/src/telas/x.tsx")).toEqual(['"@perfil": METAS_FASE']);
    expect(importsProibidos('import { PERFIL, type Academia, type Periodo } from "@perfil";', "novo/src/x.ts")).toEqual([]);
    expect(importsProibidos('import type { Perfil } from "./perfil";', "novo/src/catalogo/validar.ts")).toEqual([]);
    expect(importsProibidos('import type { Perfil } from "../catalogo/perfil";', "novo/src/telas/x.tsx")).toEqual([]);
    expect(importsProibidos('import {\n  PERFIL,\n  EXPOE,\n} from "@perfil";', "novo/src/x.ts")).toEqual(['"@perfil": EXPOE']);
  });

  it("os momentos do cardápio e as palavras novas do motor são vocabulário (E5, F1)", () => {
    const M = new Set(["cafe", "almoco", "lanche", "jantar", "sobremesa", "mercado", "farmacia", "online", "mural", "produtos"]);
    expect(idsCitados('type M = "cafe" | "almoco" | "lanche" | "jantar" | "sobremesa";', M)).toEqual([]);
    expect(idsCitados('type L = "mercado" | "farmacia" | "online"; const s = ["mural", "produtos"];', M)).toEqual([]);
    expect(idsCitados('const t = "comida";', new Set(["comida"]))).toEqual(["comida"]); // o atributo de comida não é vocabulário
  });

  it("idsDoPerfil vê produtos, receitas, refeições, áreas, murais e pinos (E5, F3)", () => {
    const catalogo = {
      ...PERFIL.catalogo,
      produtos: [{ id: "pote-inventado", nome: "Pote", lugar: "mercado" as const, precoRef: 1, unidade: "kg", atributo: "a" }],
      receitas: [{ id: "receita-inventada", nome: "R", porcoes: 1, ingredientes: [], passos: ["p"], kcalPorcao: 1, proteinaPorcao: 1 }],
      cardapios: [{ fase: "f", refeicoes: [{ id: "refeicao-inventada", momento: "jantar" as const, dias: [1], porcoes: 1, receita: "r" }] }],
      areas: [{ id: "area-inventada", nome: "A", resumo: "r", cor: PERFIL.catalogo.atributos[0].cor, atributos: [], secoes: ["rotina" as const] }],
      murais: [{ id: "mural-inventado", nome: "M", pinos: [{ id: "pino-inventado", titulo: "P" }] }],
    };
    const ids = idsDoPerfil({ ...PERFIL, catalogo });
    for (const id of ["pote-inventado", "receita-inventada", "refeicao-inventada", "area-inventada", "mural-inventado", "pino-inventado"]) {
      expect(ids.has(id), id).toBe(true);
    }
  });

  it("vi.mock e companhia contam como import (revisão)", () => {
    const f = "novo/tests/telas/x.test.tsx";
    expect(importsProibidos('vi.mock("@/perfil/conteudo");', f)).toEqual(["@/perfil/conteudo"]);
    expect(importsProibidos('vi.mock("@/catalogo/tipos", () => ({}));', f)).toEqual([]);
    expect(importsProibidos("vi.doMock('../../src/perfil/marca');", f)).toEqual(["../../src/perfil/marca"]);
    expect(importsProibidos('await vi.importActual("@perfil/index");', f)).toEqual(["@perfil/index"]);
    expect(importsProibidos('await vi.importMock<typeof X>("@/perfil");', f)).toEqual(["@/perfil"]);
    expect(importsProibidos('const m = await import("../perfil/conteudo");', "novo/src/telas/x.tsx")).toEqual(["../perfil/conteudo"]);
    expect(importsProibidos('vi.mock("@perfil", () => ({}));', f)).toEqual(['"@perfil": *']);
  });
});

const relativo = (f: string) => relative(RAIZ, f).replaceAll("\\", "/");

describe("fronteira do código", () => {
  const arquivos = arquivosDoMotor();

  it("acha os arquivos do motor", () => {
    expect(arquivos.length).toBeGreaterThan(20);
    expect(arquivos.map(relativo)).not.toContainEqual(expect.stringMatching(/^novo\/src\/perfil\//));
  });

  it("nenhum arquivo do motor importa de dentro do perfil", () => {
    const achados = arquivos.flatMap((f) => importsProibidos(readFileSync(f, "utf8"), relativo(f)).map((x) => `${relativo(f)}: ${x}`));
    expect(achados).toEqual([]);
  });

  it("nenhum arquivo do motor cita id, nome de fase ou nome de academia do perfil", () => {
    const ids = idsDoPerfil(PERFIL);
    const nomes = [...PERFIL.catalogo.fases.map((f) => f.nome), ...Object.values(PERFIL.academias.nomes)];
    const achados = arquivos.flatMap((f) => {
      const texto = readFileSync(f, "utf8");
      return [...idsCitados(texto, ids), ...nomesCitados(texto, nomes)].map((x) => `${relativo(f)}: ${x}`);
    });
    expect(achados).toEqual([]);
  });

  it("as cores de atributo do perfil entram na varredura", () => {
    const ids = idsDoPerfil(PERFIL);
    for (const c of Object.keys(PERFIL.marca.coresAtributo)) expect(ids.has(c), c).toBe(true);
  });

  it("nenhuma classe do motor fixa cor de atributo", () => {
    const ids = idsDoPerfil(PERFIL);
    const achados = arquivos.flatMap((f) => classesDeCorCitadas(readFileSync(f, "utf8"), ids).map((x) => `${relativo(f)}: ${x}`));
    expect(achados).toEqual([]);
  });

  it("nenhum hex fora da marca: motor, index.html, index.css, tailwind.config.ts e vite.config.ts", () => {
    const build = ["novo/index.html", "novo/src/index.css", "novo/tailwind.config.ts", "novo/vite.config.ts"].map((f) => join(RAIZ, f));
    const achados = [...arquivos, ...build].filter((f) => HEX.test(readFileSync(f, "utf8"))).map(relativo);
    expect(achados).toEqual([]);
  });

  it("o perfil não fica de fora da varredura por engano", () => {
    expect(readFileSync(join(RAIZ, "novo/src/perfil/index.ts"), "utf8")).toContain("PERFIL");
  });
});

describe("fronteira dos testes", () => {
  const arquivos = arquivosDeTesteDoMotor();
  const ids = idsDoPerfil(PERFIL);
  const nomes = [...PERFIL.catalogo.fases.map((f) => f.nome), ...Object.values(PERFIL.academias.nomes)];

  it("acha os testes do motor", () => {
    expect(arquivos.length).toBeGreaterThan(0);
    expect(arquivos.map(relativo)).not.toContainEqual(expect.stringMatching(/^novo\/tests\/perfil\//));
  });

  it("nenhum teste do motor cita o perfil dela", () => {
    const achados = arquivos.flatMap((f) => {
      const texto = readFileSync(f, "utf8");
      return [...importsProibidos(texto, relativo(f)), ...idsCitados(texto, ids), ...nomesCitados(texto, nomes)].map((x) => `${relativo(f)}: ${x}`);
    });
    expect(achados).toEqual([]);
  });
});
