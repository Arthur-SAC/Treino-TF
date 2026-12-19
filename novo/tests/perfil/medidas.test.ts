import { EXPOE, PERFIL, type IdMedida } from "@perfil";
import { CATALOGO, validarPerfil } from "@/catalogo";
import { medidaDoCatalogo } from "@/catalogo/consultas";
import type { Instrucao } from "@/catalogo/tipos";
import { ordemDaFita } from "@/medir/ordem";
import { MARCA } from "@/perfil/marca";

const MEDIDAS = CATALOGO.medidas;
const FITA = ordemDaFita(CATALOGO, "peso");
const medida = (id: IdMedida) => medidaDoCatalogo(CATALOGO, id);
const instrucao = (id: IdMedida): Instrucao => CATALOGO.instrucoes[medida(id).instrucao];
const passos = (id: IdMedida) => instrucao(id).passos.join(" ");
const svg = (texto: string) => new DOMParser().parseFromString(texto, "image/svg+xml");
const marcaDaFita = (id: IdMedida) => {
  const marca = svg(medida(id).figura!).querySelector("[data-marca]")!;
  return { x1: Number(marca.getAttribute("x1")), x2: Number(marca.getAttribute("x2")), y1: marca.getAttribute("y1"), y2: marca.getAttribute("y2") };
};
/** Todas as instruções de medir: as 12 medidas, as fotos e as regras da fita. */
const IDS_INSTRUCAO = [...MEDIDAS.map((m) => m.instrucao), PERFIL.medir.fotos.instrucao, PERFIL.medir.fita.instrucao];
const FIGURAS = [...MEDIDAS.map((m) => [m.id, m.figura!]), ["fotos", PERFIL.medir.fotos.figura], ["fita", PERFIL.medir.fita.figura]];

describe("as 12 medidas dela", () => {
  it("tem as 12 medidas, uma vez cada, com peso primeiro", () => {
    expect(MEDIDAS.map((m) => m.id)).toEqual(["peso", "pescoco", "ombro", "busto", "sobBusto", "cinturaFina", "cinturaUmbigo", "quadril", "coxaE", "coxaD", "bracoE", "bracoD"]);
    expect(FITA).toEqual(MEDIDAS.map((m) => m.id).slice(1));
    expect(FITA).toHaveLength(11);
  });

  it("nomes visíveis, nenhum expõe", () => {
    expect(MEDIDAS.map((m) => m.nome)).toEqual(["Peso", "Pescoço", "Ombro", "Busto", "Sob-busto", "Cintura fina", "Cintura no umbigo", "Quadril", "Coxa esquerda", "Coxa direita", "Braço esquerdo", "Braço direito"]);
    for (const m of MEDIDAS) expect(EXPOE.test(m.nome), m.nome).toBe(false);
  });

  it("peso em kg, o resto em cm", () => {
    expect(medida("peso").unidade).toBe("kg");
    expect(MEDIDAS.filter((m) => m.unidade === "cm")).toHaveLength(11);
  });

  it("o perfil real continua válido", () => expect(validarPerfil(PERFIL)).toEqual([]));
});

describe("instruções de medir", () => {
  it("cada medida tem a sua, com id próprio", () => {
    expect(medida("sobBusto").instrucao).toBe("i-medir-sob-busto");
    expect(medida("coxaE").instrucao).toBe("i-medir-coxa-e");
    expect(new Set(IDS_INSTRUCAO).size).toBe(14);
    expect(PERFIL.medir.fotos.instrucao).toBe("i-medir-fotos");
    expect(PERFIL.medir.fita.instrucao).toBe("i-medir-fita");
  });

  it("os minutos da abertura: 2 na pesagem, 25 na completa", () => expect(PERFIL.medir.minutos).toEqual({ pesagem: 2, completo: 25 }));

  it("fotos: quem tirou pela câmera apaga da galeria depois (o Google Fotos copia pra nuvem)", () => {
    expect(CATALOGO.instrucoes[PERFIL.medir.fotos.instrucao].passos).toContain(
      "Se tirou pela câmera do celular, apague da galeria depois de pôr aqui: o Google Fotos copia pra nuvem.",
    );
  });

  it("todos os campos preenchidos, passo de até 200 caracteres e nada que exponha com a tela aberta", () => {
    for (const id of IDS_INSTRUCAO) {
      const ins = CATALOGO.instrucoes[id];
      expect(ins, id).toBeDefined();
      for (const t of [ins.praQueServe, ins.quanto, ins.praRenderMais, ins.comoSaberSeEstaCerto, ins.adaptar.maisFacil, ins.adaptar.maisDificil]) expect(t.trim(), id).not.toBe("");
      expect(ins.errosComuns.length, id).toBeGreaterThan(0);
      for (const p of ins.passos) expect(p.length, p).toBeLessThanOrEqual(200);
      expect(EXPOE.test(JSON.stringify(ins)), id).toBe(false);
    }
  });

  it("as 11 da fita têm as regras comuns: tronco paralelo ao chão, braço e coxa em ângulo reto com o membro", () => {
    const membro = (id: IdMedida) => id.startsWith("coxa") || id.startsWith("braco");
    expect(FITA.filter(membro)).toEqual(["coxaE", "coxaD", "bracoE", "bracoD"]);
    for (const id of FITA) {
      const ins = instrucao(id);
      expect(ins.quanto, id).toBe("2 medidas. Se a diferença passar de 0,5 cm, meça a 3ª e anote a do meio. Se não passar, anote a segunda.");
      if (membro(id)) {
        expect(ins.praRenderMais, id).toMatch(/músculo solto/);
        expect(ins.comoSaberSeEstaCerto, id).toMatch(/ângulo reto com o membro/);
        expect(ins.comoSaberSeEstaCerto, id).not.toMatch(/chão/);
        expect(JSON.stringify(ins.errosComuns), id).not.toMatch(/barriga|prender o ar/);
      } else {
        expect(ins.praRenderMais, id).toMatch(/fim de uma expiração normal/);
        expect(ins.comoSaberSeEstaCerto, id).toMatch(/paralela ao chão/);
        expect(ins.errosComuns, id).toEqual(expect.arrayContaining(["Fita torta (mais alta atrás).", "Apertar até afundar a pele.", "Encolher a barriga ou prender o ar."]));
      }
    }
  });

  it("cintura fina: sempre no meio entre a costela e o osso do quadril, nunca pelo ponto mais fino nem pelo umbigo", () => {
    const ins = instrucao("cinturaFina");
    expect(passos("cinturaFina")).not.toMatch(/mais estreit|mais fin/);
    expect(ins.errosComuns.join(" ")).toMatch(/ponto mais fino/);
    expect(ins.adaptar.maisDificil).toMatch(/última costela.*osso do quadril.*meio/);
    expect(ins.adaptar.maisDificil).not.toMatch(/acima do umbigo/);
  });

  it("pescoço e sob-busto: referências que não expõem e não mudam com o corpo", () => {
    expect(JSON.stringify(CATALOGO.instrucoes)).not.toMatch(/pomo/i);
    expect(passos("pescoco")).toMatch(/meio do pescoço/);
    expect(instrucao("sobBusto").adaptar.maisDificil).toMatch(/osso do meio do peito/);
    expect(instrucao("sobBusto").adaptar.maisDificil).not.toMatch(/umbigo/);
  });

  it("passos de lado dizem 'sua esquerda' / 'sua direita'", () => {
    for (const id of ["coxaE", "bracoE"] as const) expect(passos(id), id).toMatch(/da sua esquerda/);
    for (const id of ["coxaD", "bracoD"] as const) expect(passos(id), id).toMatch(/da sua direita/);
  });

  it("ombro e braço dizem como medir sozinha", () => {
    expect(instrucao("ombro").adaptar.maisFacil).toMatch(/cruze as pontas na frente.*solte os ombros e os braços.*só então leia/i);
    for (const id of ["bracoE", "bracoD"] as const) expect(passos(id), id).toMatch(/pontas da fita com a outra mão e relaxe o braço.*antes de ler/);
  });

  it("a referência pra repetir o ponto é própria de cada medida", () => {
    const dificil = (id: IdMedida) => instrucao(id).adaptar.maisDificil;
    // 11 medidas, com coxa e braço iguais nos dois lados.
    expect(new Set(FITA.map(dificil)).size).toBe(9);
    expect(dificil("cinturaUmbigo")).not.toMatch(/dedos/);
    for (const id of FITA) expect(/cotovelo/.test(dificil(id)), id).toBe(id.startsWith("braco"));
  });

  it("cintura fina: entre a última costela e o osso do quadril, no meio do caminho", () => {
    expect(passos("cinturaFina")).toMatch(/última costela/);
    expect(passos("cinturaFina")).toMatch(/osso do quadril/);
    expect(passos("cinturaFina")).toMatch(/meio do caminho entre os dois, dos dois lados/);
  });

  it("fotos: timer no ajuste do celular, sempre o lado esquerdo", () => {
    const ins = CATALOGO.instrucoes[PERFIL.medir.fotos.instrucao];
    expect(ins.ajusteAparelho).toMatch(/altura do umbigo.*10 s/);
    expect(ins.passos.join(" ")).toMatch(/lado esquerdo/);
    expect(PERFIL.medir.fotos.lado).toBe("esquerdo");
  });
});

describe("desenhos", () => {
  it("são SVG válidos e escaláveis, só com cores da marca", () => {
    const daMarca = Object.values(MARCA.cores).map((c) => c.toLowerCase());
    for (const [id, figura] of FIGURAS) {
      expect(figura, id).toMatch(/^<svg[^>]*viewBox="0 0 \d+ \d+"/);
      expect(figura, id).not.toMatch(/<svg[^>]*\swidth=/);
      expect(svg(figura).querySelector("parsererror"), id).toBeNull();
      expect(figura, id).not.toMatch(/NaN|undefined/);
      for (const [cor] of figura.matchAll(/#[0-9a-f]{3,8}/gi)) expect(daMarca, `${id}: ${cor}`).toContain(cor.toLowerCase());
      expect(svg(figura).querySelector("[data-marca]"), id).not.toBeNull();
    }
  });

  it("a fita é reta em toda medida", () => {
    for (const id of FITA) {
      const { x1, x2, y1, y2 } = marcaDaFita(id);
      expect(y1, id).toBe(y2);
      expect(x2, id).toBeGreaterThan(x1);
    }
  });

  it("o lado esquerdo dela é marcado à direita de quem olha", () => {
    for (const id of ["coxaE", "bracoE"] as const) expect(marcaDaFita(id).x1, id).toBeGreaterThan(50);
    for (const id of ["coxaD", "bracoD"] as const) expect(marcaDaFita(id).x2, id).toBeLessThan(50);
  });

  it("cada medida tem o seu desenho", () => expect(new Set(FIGURAS.map(([, f]) => f)).size).toBe(14));
});

it("metas e progresso dela chegam ao motor pelo perfil", () => {
  expect(PERFIL.metas).toMatchObject({ cadencia: { pesoDias: 7, fitaEFotosDias: 28 }, perdaKgSemana: [0.5, 0.7], verbaCuidadoMes: 200 });
  expect(PERFIL.progresso.destaque).toEqual({ medida: "cinturaFina", rotulo: "Cintura" });
  expect(PERFIL.progresso.razao).toEqual({ num: "cinturaFina", den: "quadril", rotulo: "C ÷ Q" });
  expect(PERFIL.progresso.resumo.map((r) => r.rotulo)).toEqual(["Quadril", "Cintura no umbigo", "Coxa E / D"]);
  expect(PERFIL.medir.faixas.peso).toEqual([35, 250]);
});
