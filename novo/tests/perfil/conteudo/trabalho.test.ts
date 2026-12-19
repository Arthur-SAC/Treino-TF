import { describe, expect, it } from "vitest";
import { CATALOGO } from "@/catalogo";
import { validarPerfil } from "@/catalogo/validar";
import { expoe, PAUSA_TRABALHO, PERFIL } from "@perfil";
import { FATIAS } from "@/perfil/conteudo/index";
import { ORDEM_POSICOES } from "@/perfil/conteudo/trabalho";
import { HA_PROIBIDOS, quantosProibidos, rotulosDaFatia } from "../proibidos";

// E6, Task 11: postura no trabalho. O guia de como sentar (item "Posição da vez", alvo posição), as 7 posições da
// vez (PERFIL.posicoes), as pausas e o 20-20-20.

const F = FATIAS.trabalho;
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);
const idsDaArea = [...ids(F.itens), ...Object.keys(F.instrucoes), "trabalho"];
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const ins = (id: string) => CATALOGO.instrucoes[id];
const texto = (id: string) => {
  const i = ins(id);
  return [i.titulo ?? "", i.praQueServe, i.quanto, ...i.passos, i.praRenderMais, i.comoSaberSeEstaCerto, ...i.errosComuns, i.adaptar.maisFacil, i.adaptar.maisDificil].join(" ");
};
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

describe("postura no trabalho (E6, Task 11)", () => {
  it("nenhum erro do perfil cita um id da área (G29)", () => {
    expect(validarPerfil(PERFIL).filter((e) => idsDaArea.some((id) => e.includes(`"${id}"`)))).toEqual([]);
  });

  it("ORDEM_POSICOES: as 7 posições do objetivo, nenhuma assimétrica seguida de outra (nem na volta), todas com título", () => {
    expect(ORDEM_POSICOES).toEqual([
      "sentar-apoiada", "sentar-pernas-cruzadas", "sentar-ativa", "sentar-de-lado", "em-pe", "sentar-pe-recolhido", "sentar-tornozelos",
    ]);
    // tornozelos cruzados mantêm os joelhos juntos e a pelve reta: não contam como assimétrica
    const assimetrica = new Set(["sentar-pernas-cruzadas", "sentar-de-lado", "sentar-pe-recolhido"]);
    ORDEM_POSICOES.forEach((id, n) => {
      const seguinte = ORDEM_POSICOES[(n + 1) % ORDEM_POSICOES.length];
      expect(assimetrica.has(id) && assimetrica.has(seguinte), `${id} → ${seguinte}`).toBe(false);
    });
    for (const id of ORDEM_POSICOES) expect(ins(id)?.titulo?.trim(), id).toBeTruthy();
  });

  it("títulos da notificação sem flexão de gênero: costas no encosto, na ponta do assento", () => {
    expect(ins("sentar-apoiada").titulo).toBe("Costas no encosto");
    expect(ins("sentar-ativa").titulo).toBe("Na ponta do assento");
    for (const id of ORDEM_POSICOES) expect(ins(id).titulo, id).not.toMatch(/\b\p{L}+(ada|ida)\b/u);
  });

  it("as que torcem a pelve: até uns 20 min com troca do lado no meio; as outras vão até a próxima pausa", () => {
    for (const id of ["sentar-pernas-cruzadas", "sentar-de-lado"]) {
      expect(ins(id).quanto, id).toMatch(/^Até uns 20 min: troque .* no meio e depois volte pro encosto até a próxima pausa\.$/);
      expect(ins(id).passos.at(-1), id).toMatch(/^No meio do tempo/);
    }
    for (const id of ["sentar-tornozelos", "sentar-pe-recolhido"]) expect(texto(id), id).toMatch(/no meio do tempo/i);
    expect(ins("sentar-ativa").quanto).toMatch(/logo depois da pausa/);
    // "pausa" só no sentido de levantar: nada de "dentro da pausa" ou "no meio da pausa"
    for (const id of ORDEM_POSICOES) expect(texto(id), id).not.toMatch(/(dentro|meio) da pausa|^Uma pausa/);
  });

  it("PERFIL.posicoes usa a ordem da fatia e começa e anda junto com a pausa dos lembretes", () => {
    expect(PERFIL.posicoes?.ordem).toBe(ORDEM_POSICOES);
    expect(PERFIL.posicoes?.inicioMin).toBe(minutos(PAUSA_TRABALHO.inicio));
    expect(PERFIL.posicoes?.intervaloMin).toBe(PAUSA_TRABALHO.intervaloMin);
    expect(PERFIL.lembretes?.pausa.inicio).toBe(PAUSA_TRABALHO.inicio);
    expect(PERFIL.lembretes?.padrao.porTipo.pausa?.intervaloMin).toBe(PAUSA_TRABALHO.intervaloMin);
  });

  it("item como-sentar abre a posição da vez; o texto é o guia de sentar (resma, encosto 100–110°, alterne)", () => {
    expect(item("como-sentar")).toMatchObject({ alvo: { tipo: "posicao" }, periodo: "no-trabalho", atributo: "trabalho" });
    const t = texto("como-sentar");
    expect(t).toMatch(/resma/);
    expect(t).toMatch(/100/);
    expect(t).toMatch(/alterne/i);
    expect(t).toMatch(/monitor/);
    expect(t).toMatch(/a melhor postura é a próxima/i);
  });

  it("ativa na ponta do assento tem o limite de 5–10 min; em pé é quando der", () => {
    expect(texto("sentar-ativa")).toMatch(/5 a 10 min/);
    expect(texto("em-pe")).toMatch(/quando der/i);
  });

  it("nenhum texto do trabalho fixa o intervalo da pausa: ele muda em /ajustes, então o texto diz 'a cada pausa' (Task 26)", () => {
    const fixo = new RegExp(`\\b${PAUSA_TRABALHO.intervaloMin}\\s*min`);
    for (const i of F.itens) expect(`${i.nome} ${i.resumo}`, i.id).not.toMatch(fixo);
    for (const [id, i] of Object.entries(F.instrucoes)) expect(JSON.stringify(i), id).not.toMatch(fixo);
    expect(ins("como-sentar").quanto).toMatch(/a cada pausa/);
    expect(ins("sentar-apoiada").quanto).toMatch(/^Até a próxima pausa/);
  });

  it("toda posição de lado ou cruzada manda alternar o lado", () => {
    for (const id of ["sentar-tornozelos", "sentar-pernas-cruzadas", "sentar-de-lado", "sentar-pe-recolhido"]) {
      expect(texto(id), id).toMatch(/altern|troque|outro lado/i);
    }
  });

  it("pausas: levantar no intervalo da pausa, com contração de glúteo em pé ou ponte em casa; 20-20-20 a ~6 m", () => {
    // Task 26: o intervalo é o configurado em /ajustes; o texto nunca fixa o número do padrão.
    expect(item("pausas").resumo).toBe("levantar e se mexer 1 a 2 min");
    expect(ins("pausas").quanto).toMatch(/a cada pausa/);
    const t = texto("pausas");
    expect(t).toMatch(/levant/i);
    expect(t).toMatch(/contra[çc][ãa]o de glúteo/i);
    expect(t).toMatch(/ponte/);
    expect(texto("olhos")).toMatch(/6 metros/);
    expect(ins("olhos").esperas).toEqual([{ passo: 0, segundos: 20 }]);
  });

  it("nada visível expõe (itens, títulos das posições que vão na notificação, atributo); sem dado pessoal", () => {
    const rotulos = [
      ...F.itens.flatMap((i) => [i.nome, i.resumo]),
      ...Object.values(F.instrucoes).map((i) => i.titulo ?? ""),
    ];
    for (const r of rotulos) expect(expoe(r), r).toBe(false);
    for (const id of Object.keys(F.instrucoes)) {
      expect(texto(id), id).not.toMatch(/feminin/i); // a tela pode estar aberta no trabalho
    }
  });

  it.skipIf(!HA_PROIBIDOS)("nenhum termo de REVISAO_PROIBIDOS nos rótulos nem no texto da área (G19)", () => {
    for (const r of rotulosDaFatia(F)) expect(quantosProibidos(r.texto), `${r.id}: termo proibido presente`).toBe(0);
    for (const id of Object.keys(F.instrucoes)) expect(quantosProibidos(texto(id)), `${id}: termo proibido presente`).toBe(0);
  });
});
