import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PERFIL, VERBA_ESTILO_MES } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { ORDEM_COMPRA_ESTILO } from "@/perfil/conteudo/estilo";
import { comprasDaSemana } from "@/lista/compras";
import { buscar } from "@/lista/busca";

// E6, Task 10: cores e estilo (a paleta, os degraus, o tamanho pela medida do quadril, a peça da semana). Rosa nunca;
// nenhum rótulo expõe. Correção do objetivo (2026-12-21, respostas 3, 4 e 22): paleta quente como padrão, o teste da
// janela só confirma (as peças deixaram de esperar o N2), a casa é onde menos passa (andrógina em casa), dois
// perfumes, argola dourada, peça extra e a ordem de compra que cabe na verba própria do estilo.

const F = FATIAS.estilo;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), ...ids(F.produtos)];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
};
const EVITAR = /\brosa\b|lavanda|pastel/i;
const textoDaArea = () => Object.keys(F.instrucoes).map(texto).join("\n");
const produto = (id: string) => F.produtos.find((p) => p.id === id)!;

describe("cores e estilo dela (E6, Task 10)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  // Antes: 3 guias de teste e "Paleta confirmada nos 3 testes" como N2, com toda peça esperando o N2. Agora o teste é
  // um só, rápido, e só confirma (decisão dela, 2026-12-21: dourado + teste).
  it("o teste da janela: branco × creme e prata × dourado, luz da janela, sem maquiagem; confirma e não trava nada", () => {
    const atr = CATALOGO.atributos.find((a) => a.id === "estilo")!;
    expect(atr.guias).toEqual(["teste-janela", "paleta", "estilo-termometro", "estilo-degraus", "estilo-medidas"]);
    for (const g of atr.guias!) expect(ins(g).titulo?.trim(), g).toBeTruthy();
    const t = texto("teste-janela");
    for (const p of [/janela/, /sem maquiagem/, /branca?/, /creme/, /alumínio|prata/, /dourado/, /não trava/]) expect(t).toMatch(p);
    expect(ins("teste-janela").comoSaberSeEstaCerto).toMatch(/acende/);
    expect(ins("teste-janela").errosComuns.some((e) => /luz amarela/.test(e))).toBe(true);
    // se der frio, só troca o metal (e o creme pelo branco)
    expect(t).toMatch(/troque o dourado pela prata/);
    const n2 = atr.niveis.find((n) => n.numero === 2)!.criterios.map((c) => c.descricao).join(" ");
    expect(n2).toMatch(/janela/);
    expect(n2).not.toMatch(/3 testes/);
    for (const id of ["teste-branco-creme", "teste-tijolo-vinho", "teste-aluminio-cobre"]) expect(CATALOGO.instrucoes[id], id).toBeUndefined();
  });

  it("paleta quente é o padrão: dourado e os quentes valem já; frio só troca o metal, sem o ramo antigo", () => {
    const passos = ins("paleta").passos.join(" ");
    expect(passos).toMatch(/dourado/i);
    expect(passos).not.toMatch(/Se 2 dos 3 testes|Se der quente/);
    expect(passos).not.toMatch(/esmeralda|cinza-carvão|branco puro/);
    const frio = ins("paleta").passos.filter((p) => /fri[oa]/.test(p));
    expect(frio).toHaveLength(1);
    expect(frio[0]).toMatch(/prata/);
    expect(ins("paleta").praQueServe).toMatch(/quente/);
  });

  it("paleta: rosa, lavanda e pastel só no 'evitar' (errosComuns), nunca nos passos nem em outro campo", () => {
    const p = ins("paleta");
    for (const passo of p.passos) expect(passo, passo).not.toMatch(EVITAR);
    const fora = [p.titulo ?? "", p.praQueServe, p.quanto, p.praRenderMais, p.comoSaberSeEstaCerto, p.adaptar.maisFacil, p.adaptar.maisDificil];
    for (const t of fora) expect(t, t).not.toMatch(EVITAR);
    const evitar = p.errosComuns.join(" ");
    expect(evitar).toMatch(/\brosa\b/i);
    expect(evitar).toMatch(/lavanda/i);
    expect(evitar).toMatch(/pastel/i);
    // as 9 de qualquer resultado e as do resultado quente
    for (const cor of ["preto-café", "chocolate", "vinho", "vermelho verdadeiro", "verde-floresta", "verde-garrafa", "azul-petróleo", "marinho", "berinjela"]) {
      expect(p.passos.join(" "), cor).toMatch(new RegExp(cor, "i"));
    }
    for (const cor of ["tijolo", "ferrugem", "terracota", "mostarda escura", "oliva", "creme"]) expect(p.passos.join(" "), cor).toMatch(new RegExp(cor, "i"));
  });

  it("nenhum outro texto da área recomenda rosa (só como o que evitar, em errosComuns)", () => {
    for (const [id, i] of Object.entries(F.instrucoes)) {
      const semEvitar = [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
      expect(semEvitar, id).not.toMatch(/\brosa\b/i);
    }
  });

  it("degraus: a verba vem da constante, vermelho sim, cozy, artista e geek, tecido que respira no calor", () => {
    const t = texto("estilo-degraus");
    // o estilo tem verba própria, separada da de cuidado (decisão dela, 2026-12-21; antes as duas eram juntas)
    expect(t).toContain(`R$ ${VERBA_ESTILO_MES}`);
    expect(t).toMatch(/verba própria/);
    expect(t).not.toMatch(/juntos/);
    expect(t).toMatch(/vermelho/i);
    expect(t).toMatch(/cozy/i);
    expect(t).toMatch(/artista/i);
    expect(t).toMatch(/geek/i);
    expect(t).toMatch(/respira/);
    // as três palavras (objetivo §4 Estilo)
    for (const p of [/aconchegante/, /forte/, /sensual/]) expect(t).toMatch(p);
    expect(texto("estilo-medidas")).toMatch(/medida do quadril/);
    expect(texto("estilo-medidas")).toMatch(/XG/);
  });

  // Antes: "discreto na rua, mais livre em casa" e o degrau de casa como a primeira peça feminina. A casa dela não é
  // segura: em casa, andrógina (objetivo §4 Estilo, termômetro).
  it("a casa é onde menos passa: nenhum texto diz 'mais livre em casa'; em casa, andrógina", () => {
    expect(textoDaArea()).not.toMatch(/mais livre em casa|livre em casa/i);
    expect(ins("estilo-degraus").praQueServe).toMatch(/andrógina em casa/);
    const t = texto("estilo-termometro");
    for (const p of [/Em casa: andrógina/, /jardineira/, /bandana/, /argola/, /amigos/, /entrega no trabalho/, /varal/, /necessaire/, /lave à mão/]) {
      expect(t).toMatch(p);
    }
    expect(texto("p-short-casa")).toMatch(/corte neutro/);
    // sutiã fica pra depois: fica nítido
    expect(texto("p-roupa-casa")).toMatch(/[Ss]utiã.*nítido/);
  });

  it("perfume: um de dia (leve, doce e floral, só ao sair) e um da noite (marcante, ocasião especial), rótulos neutros", () => {
    const dia = texto(produto("perfume-dia").instrucao!);
    for (const p of [/leve/, /doce/, /floral/, /hora de sair/, /Em casa, sem perfume/]) expect(dia).toMatch(p);
    // decisão dela (2026-12-21): só ao sair; em casa, nenhum perfume (antes: "em casa, só o de dia, e pouco")
    expect(dia).not.toMatch(/[Dd]epois do banho/);
    expect(texto("estilo-termometro")).toMatch(/em casa, nenhum/);
    expect(texto("estilo-termometro")).not.toMatch(/só o de dia, e pouco/);
    expect(texto(produto("perfume-noite").instrucao!)).toMatch(/marcante/);
    expect(texto(produto("perfume-noite").instrucao!)).toMatch(/ocasião especial/);
    expect(ins(produto("perfume-noite").instrucao!).praVoces).toMatch(/encontr/);
    expect(produto("perfume-dia").nome).toBe("Perfume de dia");
    expect(produto("perfume-noite").nome).toBe("Perfume da noite");
    expect(produto("perfume-dia").duraDias).toBeGreaterThan(0);
  });

  // Antes: "Peça da noite", com lingerie, "pra ela" e "encontros" no texto aberto. Revisão: rótulo "Peça extra" e o
  // íntimo só no praVoces (fora da busca); o resto fala em ocasião especial.
  it("argola dourada (só com amigos) e a peça extra: rótulo neutro, texto neutro, o íntimo só no praVoces", () => {
    expect(produto("argola").nome).toMatch(/dourad/i);
    expect(texto(produto("argola").instrucao!)).toMatch(/amigos/);
    const extra = produto("peca-extra");
    expect(extra.nome).toBe("Peça extra");
    expect(texto(extra.instrucao!)).toMatch(/ocasião especial/);
    expect(texto(extra.instrucao!)).toMatch(/medida do quadril/);
    expect(texto(extra.instrucao!)).toMatch(/necessaire/);
    expect(ins(extra.instrucao!).praVoces).toMatch(/lingerie/i);
    const INTIMO = /lingerie|calcinha|\brenda\b|sutiã|pra ela|encontr|cama|vocês duas|provoca/i;
    for (const id of [extra.instrucao!, produto("perfume-noite").instrucao!]) expect(texto(id), id).not.toMatch(INTIMO);
  });

  it("a busca não acha nada por lingerie, calcinha ou sutiã", () => {
    for (const q of ["lingerie", "calcinha", "sutiã"]) expect(buscar(CATALOGO, q, "fundacao"), q).toEqual([]);
  });

  it("ordem de compra: cada mês cabe na verba do estilo, toda peça aparece, e a Peça da semana mostra a ordem", () => {
    const preco = (id: string) => produto(id).precoRef;
    for (const [i, mes] of ORDEM_COMPRA_ESTILO.entries()) {
      for (const id of mes) expect(produto(id), id).toBeDefined();
      expect(mes.reduce((t, id) => t + preco(id), 0), `${i + 1}º mês`).toBeLessThanOrEqual(VERBA_ESTILO_MES);
    }
    expect(new Set(ORDEM_COMPRA_ESTILO.flat())).toEqual(new Set(ids(F.produtos)));
    // só peças novas na ordem; a reposição corre pelo duraDias e pode empurrar uma peça pro mês seguinte (o texto diz)
    expect(ORDEM_COMPRA_ESTILO.flat()).toHaveLength(F.produtos.length);
    // a fila da Compras (depoisDe) segue a ordem: a peça nova de cada mês espera as peças novas do mês anterior
    expect(produto("roupa-casa").depoisDe).toBeUndefined();
    expect(produto("perfume-dia").depoisDe).toBeUndefined();
    expect(produto("perfume-noite").depoisDe).toEqual(["roupa-casa", "perfume-dia", "argola"]);
    expect(produto("calca").depoisDe).toEqual(["perfume-noite"]);
    expect(produto("short-casa").depoisDe).toEqual(["calca", "peca-roupa", "peca-extra"]);
    const semana = ins("estilo-semana").passos.join(" ");
    for (const [i, mes] of ORDEM_COMPRA_ESTILO.entries()) {
      expect(semana).toContain(`${i + 1}º mês`);
      for (const id of mes) expect(semana).toContain(produto(id).nome);
    }
    expect(semana).toMatch(/uns 4 meses depois da compra/);
    expect(semana).toMatch(/empurra a peça nova pro mês seguinte/);
    expect(semana).not.toMatch(/4º mês: .*Perfume de dia/);
  });

  it("na Compras da Fundação, a fila do estilo anda mês a mês", () => {
    const ancora = { referenciaA: "2026-W51", trocas: {} };
    const doEstilo = (semana: string, ultimaCompra: Record<string, string>) =>
      comprasDaSemana(CATALOGO, "fundacao", semana, { ancora, ultimaCompra, niveis: {} }).filter((i) => i.atributo === "estilo").map((i) => i.produto);
    expect(doEstilo("2026-W52", {})).toEqual(["roupa-casa", "perfume-dia", "argola"]);
    const mes1 = { "roupa-casa": "2026-W52", "perfume-dia": "2026-W52", argola: "2026-W52" };
    expect(doEstilo("2026-W53", mes1)).toEqual([]); // W53 começa em 28/12: ainda dezembro
    expect(doEstilo("2027-W01", mes1)).toEqual(["perfume-noite"]); // W01 começa em 04/01
    expect(doEstilo("2027-W06", { ...mes1, "perfume-noite": "2027-W02" })).toEqual(["calca", "peca-roupa", "peca-extra"]);
  });

  it("peça da semana: sábado depois do trabalho, em toda fase", () => {
    expect(item("estilo-semana")).toMatchObject({
      nome: "Peça da semana", resumo: "Olhar a lista e escolher 1 peça", periodo: "depois-trabalho", dias: [6], atributo: "estilo",
    });
    for (const f of CATALOGO.fases) expect(f.itens, f.id).toContain("estilo-semana");
  });

  // Antes: todos com nivelMin 2 (esperavam a paleta confirmada). Agora nenhum espera: o teste só confirma.
  it("produtos neutros: nenhum expõe; o nome real fica só na instrução; nenhum espera nível", () => {
    expect(F.produtos.length).toBeGreaterThan(0);
    for (const p of F.produtos) {
      expect(expoe(p.nome), p.nome).toBe(false);
      expect(p.atributo, p.id).toBe("estilo");
      expect(p.nivelMin, p.id).toBeUndefined();
      expect(p.precoRef, p.id).toBeLessThanOrEqual(VERBA_ESTILO_MES);
      expect(p.instrucao, p.id).toBeDefined();
      expect(expoe(ins(p.instrucao!).titulo ?? ""), p.id).toBe(false);
    }
    const casa = F.produtos.find((p) => p.nome === "Roupa de casa")!;
    expect(casa).toBeDefined();
    expect(texto(casa.instrucao!)).toMatch(/calcinha/i);
    expect(texto(casa.instrucao!)).toMatch(/medida do quadril/);
    expect(F.produtos.some((p) => p.nome === "Peça de roupa")).toBe(true);
    // roupa em clima quente: tecido que respira em toda peça de roupa
    for (const id of ["roupa-casa", "short-casa", "calca", "peca-roupa", "peca-extra"]) expect(texto(produto(id).instrucao!), id).toMatch(/algodão|linho|viscose/);
  });

  it("a área Estilo mostra os guias e tem produto na seção Produtos; o mural tem as 9 cores de qualquer resultado", () => {
    const area = CATALOGO.areas.find((a) => a.id === "estilo")!;
    expect(area.secoes).toEqual(expect.arrayContaining(["guias", "produtos", "mural"]));
    expect(CATALOGO.produtos.some((p) => area.atributos.includes(p.atributo))).toBe(true);
    const cores = CATALOGO.murais.find((m) => m.id === "mural-cores")!;
    expect(cores.pinos.map((p) => p.titulo)).toEqual(expect.arrayContaining(["Chocolate", "Verde-garrafa"]));
  });
});
