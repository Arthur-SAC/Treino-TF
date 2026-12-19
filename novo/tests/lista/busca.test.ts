import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import type { Catalogo } from "@/catalogo/tipos";
import { buscar, normalizar } from "@/lista/busca";
import { areaDaSecao, areaDoAtributo, DIAS_SLUG } from "@/lista/areas";

// Motor: só o perfil de exemplo. Os mesmos casos com o conteúdo dela estão em tests/perfil/lista-busca.test.ts.
const c = CATALOGO;
const f = "etapa-um";
const titulos = (r: { titulo: string }[]) => r.map((x) => x.titulo);
const copia = (): Catalogo => structuredClone(CATALOGO);

describe("normalizar", () => {
  it("tira acento, põe em minúscula, colapsa e apara os espaços", () => {
    expect(normalizar("  Elevação   de QUADRIL ")).toBe("elevacao de quadril");
    expect(normalizar("Çà\tñ")).toBe("ca n");
  });
});

describe("buscar", () => {
  it("ignora acento, caixa e espaço sobrando", () => {
    const r = buscar(c, "  ELEVAÇÃO ", f);
    expect(r.length).toBeGreaterThan(0);
    expect(r).toEqual(buscar(c, "elevacao", f));
  });

  it("vários termos: todos precisam aparecer", () => {
    expect(titulos(buscar(c, "elevacao quad", f))).toEqual(
      expect.arrayContaining(["Elevação de quadril na máquina", "Elevação de quadril com barra"]),
    );
    expect(titulos(buscar(c, "elevacao maquina", f))).toContain("Elevação de quadril na máquina");
    expect(titulos(buscar(c, "elevacao maquina", f))).not.toContain("Elevação de quadril com barra");
    expect(buscar(c, "elevacao lentilha", f)).toEqual([]);
  });

  it("o texto de praVoces não entra no índice: buscar uma palavra que só existe nele não acha nada (Task 26)", () => {
    const cat = copia();
    const alvo = cat.itens[0];
    cat.instrucoes[alvo.instrucao].praVoces = "Xilofonezinho só pra vocês.";
    expect(buscar(cat, "xilofonezinho", f)).toEqual([]);
    cat.instrucoes[alvo.instrucao].passos = [...cat.instrucoes[alvo.instrucao].passos, "Xilofonezinho no passo."];
    expect(buscar(cat, "xilofonezinho", f).map((r) => r.id)).toContain(alvo.id);
  });

  it("acha pela instrução e devolve o dono, com o rótulo neutro", () => {
    const r = buscar(c, "incline o TRONCO pro lado", f); // passo da instrução de alongar-cedo
    expect(r[0]).toEqual({ tipo: "item", id: "alongar-cedo", titulo: "Alongar cedo", rota: "/item/alongar-cedo" });
  });

  it("resultado nunca carrega trecho do texto que casou", () => {
    for (const consulta of ["sopa", "engrosse", "incline", "volta", "elevacao"]) {
      const r = buscar(c, consulta, f);
      expect(r.length, consulta).toBeGreaterThan(0);
      for (const x of r) expect(Object.keys(x).sort(), consulta).toEqual(["id", "rota", "tipo", "titulo"]);
    }
    // O passo que casou não aparece em nenhum campo.
    expect(JSON.stringify(buscar(c, "engrosse", f))).not.toMatch(/engrosse/i);
  });

  it("acha exercício, item de treino, treino, produto, receita e medida com a rota certa", () => {
    expect(buscar(c, "prensa sentada", f)).toContainEqual({ tipo: "exercicio", id: "prensa-sentada", titulo: "Prensa sentada", rota: "/exercicio/prensa-sentada" });
    // Item de treino abre a sessão (rotaDoItem), nunca /item/.
    expect(buscar(c, "treino pernas a", f)).toContainEqual({ tipo: "item", id: "treino-pernas-seg", titulo: "Treino · Pernas A", rota: "/treino/pernas-seg" });
    expect(buscar(c, "pernas a (seg)", f)).toContainEqual({ tipo: "treino", id: "pernas-seg", titulo: "Pernas A (seg) · Etapa um", rota: "/lista/corpo/etapa-um/treino/segunda" });
    // Task 26: o nome do treino se repete entre fases; o resultado leva a fase pra ela saber qual abre.
    const outra = copia();
    outra.treinos.push({ ...outra.treinos[0], id: "pernas-seg-2", fase: "etapa-dois" });
    expect(titulos(buscar(outra, "pernas a (seg)", f).filter((r) => r.tipo === "treino"))).toEqual(["Pernas A (seg) · Etapa um", "Pernas A (seg) · Etapa dois"]);
    expect(buscar(c, "locao", f)).toContainEqual({ tipo: "produto", id: "locao", titulo: "Loção", rota: "/lista/cuidados/etapa-um/produtos/locao" });
    expect(buscar(c, "panqueca", f)).toContainEqual({ tipo: "receita", id: "panqueca-aveia", titulo: "Panqueca de aveia", rota: "/lista/cozinha/etapa-um/receitas/panqueca-aveia" });
    expect(buscar(c, "volta da cintura", f)).toContainEqual({ tipo: "medida", id: "volta-cintura", titulo: "Volta da cintura", rota: "/progresso/medidas" });
  });

  it("receita acha pelo nome do ingrediente e pelos passos; produto pela unidade", () => {
    expect(titulos(buscar(c, "aveia", f))).toEqual(expect.arrayContaining(["Aveia em flocos", "Panqueca de aveia", "Sopa de lentilha"]));
    expect(buscar(c, "doure", f).map((r) => r.id)).toEqual(["panqueca-aveia"]);
    expect(buscar(c, "frasco", f).map((r) => r.id)).toEqual(["locao"]);
  });

  it("receita só da fase dada; treino leva à fase dele", () => {
    expect(buscar(c, "panqueca", "etapa-dois")).toEqual([]);
    expect(buscar(c, "pernas a (seg)", "etapa-dois")).toContainEqual(expect.objectContaining({ rota: "/lista/corpo/etapa-um/treino/segunda" }));
  });

  it("só devolve o que tem camada: produto sem área com produtos e receita sem área de receitas ficam de fora", () => {
    const semProdutos = copia();
    semProdutos.areas = semProdutos.areas.map((a) => ({ ...a, secoes: a.secoes.filter((s) => s !== "produtos") }));
    expect(buscar(semProdutos, "locao", f).filter((r) => r.tipo === "produto")).toEqual([]);
    const semReceitas = copia();
    semReceitas.areas = semReceitas.areas.map((a) => ({ ...a, secoes: a.secoes.filter((s) => s !== "receitas") }));
    expect(buscar(semReceitas, "panqueca", f).filter((r) => r.tipo === "receita")).toEqual([]);
    const semTreino = copia();
    semTreino.areas = semTreino.areas.filter((a) => !a.secoes.includes("treino"));
    expect(buscar(semTreino, "pernas a (seg)", f).filter((r) => r.tipo === "treino")).toEqual([]);
  });

  it("instrução sem dono não aparece", () => {
    const c2 = copia();
    c2.instrucoes["i-solta"] = { ...c2.instrucoes["alongar-cedo"], passos: ["Frase avulsa zabumba."] };
    expect(buscar(c2, "zabumba", f)).toEqual([]);
  });

  it("título que começa com a busca vem antes do que só casou no texto", () => {
    // "Lentilha" começa com a busca; "Sopa de lentilha" só a contém no nome.
    const r = buscar(c, "lentilha", f);
    expect(r[0]).toMatchObject({ titulo: "Lentilha" });
    const nomes = r.map((x) => x.titulo);
    expect(nomes.indexOf("Lentilha")).toBeLessThan(nomes.indexOf("Sopa de lentilha"));
    // A prensa vem antes no catálogo, mas só casa no texto da instrução: o item "Rabisco", que casa no nome, vem primeiro.
    const c2 = copia();
    c2.instrucoes["i-prensa"] = { ...c2.instrucoes["i-prensa"], praRenderMais: "Pense num rabisco." };
    const r2 = buscar(c2, "rabisco", f);
    expect(r2.map((x) => x.id)).toEqual(["rabisco", "prensa"]);
  });

  it("devolve no máximo 30", () => {
    expect(buscar(c, "a", f).length).toBe(30);
  });

  it("consulta vazia ou só espaço devolve []", () => {
    expect(buscar(c, "", f)).toEqual([]);
    expect(buscar(c, "   ", f)).toEqual([]);
  });
});

describe("áreas", () => {
  it("DIAS_SLUG vai de domingo a sábado, sem acento, no índice do getDay", () => {
    expect(DIAS_SLUG).toEqual(["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"]);
  });

  it("areaDoAtributo e areaDaSecao devolvem a primeira área na ordem do catálogo", () => {
    expect(areaDoAtributo(c, "ritmo")?.id).toBe("cuidados");
    expect(areaDoAtributo(c, "rabisco")).toBeUndefined();
    expect(areaDaSecao(c, "receitas")?.id).toBe("cozinha");
    expect(areaDaSecao(c, "produtos")?.id).toBe("cozinha");
    expect(areaDaSecao(c, "treino")?.id).toBe("corpo");
  });
});
