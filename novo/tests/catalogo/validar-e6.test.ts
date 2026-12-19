import { PERFIL } from "@perfil";
import { validarCatalogo, validarPerfil } from "@/catalogo/validar";
import type { Perfil } from "@/catalogo/perfil";
import type { Catalogo, Instrucao, ItemRotina } from "@/catalogo/tipos";
import { base, baseComTreino, baseLista, instrucaoCompleta } from "./base";

// E6, Task 1: as exigências que estavam opcionais ficam obrigatórias. Motor: só ids do perfil de exemplo
// (no plano, "i-cafe", "cintura", "fundacao", "pizza" e "frango" descrevem o perfil dela).

const erros = (mexer: (c: Catalogo) => void, montar: () => Catalogo = base) => {
  const c = montar();
  mexer(c);
  return validarCatalogo(c);
};
const manha = (c: Catalogo): Instrucao => c.instrucoes["i-manha"];
const comCatalogo = (mexer: (c: Catalogo) => void, p: Perfil = PERFIL): Perfil => {
  const catalogo = structuredClone({ ...p.catalogo }) as Catalogo;
  mexer(catalogo);
  return { ...p, catalogo };
};

describe("validarCatalogo: instrução completa em toda instrução", () => {
  it("base completa não tem erros", () => expect(validarCatalogo(base())).toEqual([]));

  it.each([
    ["praQueServe", 'Instrução "i-manha": sem "pra que serve"'],
    ["quanto", 'Instrução "i-manha": sem "quanto"'],
    ["comoSaberSeEstaCerto", 'Instrução "i-manha": sem "como saber se está certo"'],
  ] as const)("instrução que não é de exercício sem %s", (campo, erro) => {
    expect(erros((c) => (manha(c)[campo] = ""))).toContain(erro);
    expect(erros((c) => (manha(c)[campo] = "  \n"))).toContain(erro);
  });

  it("sem erros comuns", () => expect(erros((c) => (manha(c).errosComuns = []))).toContain('Instrução "i-manha": sem erros comuns'));

  // G11: as mensagens de "como adaptar" continuam as de antes (uma pra cada lado)
  it("adaptar incompleto", () => {
    const e = erros((c) => (manha(c).adaptar = { maisFacil: "", maisDificil: " " }));
    expect(e).toContain('Instrução "i-manha": sem "mais fácil"');
    expect(e).toContain('Instrução "i-manha": sem "mais difícil"');
  });

  it("instrução de exercício incompleta dá cada erro uma vez só", () => {
    const c = baseComTreino();
    c.instrucoes["i-hip"].praQueServe = "";
    expect(validarCatalogo(c).filter((e) => e === 'Instrução "i-hip": sem "pra que serve"')).toHaveLength(1);
  });

  it("figura da instrução: vazia ou com código dá erro; SVG limpo passa (Task 26)", () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0H10"/></svg>';
    expect(erros((c) => (manha(c).figura = svg))).toEqual([]);
    expect(erros((c) => (manha(c).figura = "  "))).toContain('Instrução "i-manha": figura vazia');
    expect(erros((c) => (manha(c).figura = '<svg onload="x()"></svg>'))).toContain('Instrução "i-manha": figura com código');
    expect(erros((c) => (manha(c).figura = "<svg><script>x()</script></svg>"))).toContain('Instrução "i-manha": figura com código');
    expect(erros((c) => (manha(c).figura = "<div>não é svg</div>"))).toContain('Instrução "i-manha": figura não é SVG');
  });

  it("passo longo", () => {
    expect(erros((c) => (manha(c).passos = ["x".repeat(201)]))).toContain('Instrução "i-manha": passo 1 longo demais (201 > 200)');
    expect(erros((c) => (manha(c).passos = ["Prepare.", "x".repeat(200)]))).toEqual([]);
  });

  it("vídeo sem mostra ou com trecho inválido", () => {
    const e = erros((c) => {
      manha(c).video!.mostra = " ";
      manha(c).video!.trecho = { inicioS: 30, fimS: 30 };
    });
    expect(e).toContain('Instrução "i-manha": vídeo sem "mostra"');
    expect(e).toContain('Instrução "i-manha": vídeo com trecho inválido');
    for (const trecho of [{ inicioS: -1, fimS: 10 }, { inicioS: 0, fimS: Number.NaN }, { inicioS: 40, fimS: 20 }]) {
      expect(erros((c) => (manha(c).video!.trecho = trecho))).toContain('Instrução "i-manha": vídeo com trecho inválido');
    }
    expect(erros((c) => (manha(c).video!.trecho = { inicioS: 0, fimS: 45 }))).toEqual([]);
  });

  it("vídeo fora do YouTube", () => {
    for (const url of ["https://vimeo.com/1", "http://youtu.be/x", "https://youtube.com.exemplo.com/watch?v=x", "não é url"]) {
      expect(erros((c) => (manha(c).video!.url = url)), url).toContain('Instrução "i-manha": vídeo fora do YouTube');
    }
    for (const url of ["https://youtu.be/x", "https://www.youtube.com/watch?v=x", "https://m.youtube.com/watch?v=x", "https://youtube.com/shorts/x"]) {
      expect(erros((c) => (manha(c).video!.url = url)), url).toEqual([]);
    }
  });

  // já passava antes da E6 (validar.ts): guarda de regressão, não precisava falhar primeiro
  it("guia inexistente", () => {
    expect(erros((c) => (c.atributos[0].guias = ["x"]))).toContain('Atributo "medida": guia "x" não existe');
  });
});

describe("validarCatalogo: cardápio completo nas fases com item de refeição", () => {
  const itemDeRefeicao: ItemRotina = {
    id: "prato-pronto", nome: "Prato pronto", resumo: "Comer o prato do dia.", periodo: "meio", dias: [0, 1, 2, 3, 4, 5, 6],
    instrucao: "i-manha", atributo: "prato", alvo: { tipo: "refeicao", momento: "almoco" },
  };
  /** baseLista com o item de refeição na fase e um cardápio que cobre café e almoço em todo dia e jantar fora da sexta. */
  const completo = (): Catalogo => {
    const c = baseLista();
    c.itens.push(structuredClone(itemDeRefeicao));
    c.fases[0].itens.push(itemDeRefeicao.id);
    c.cardapios[0].refeicoes = [
      { id: "cafe-todo-dia", momento: "cafe", dias: [0, 1, 2, 3, 4, 5, 6], porcoes: 1, receita: "sopa" },
      { id: "prato-do-dia", momento: "almoco", dias: [0, 1, 2, 3, 4, 5, 6], porcoes: 1, receita: "sopa" },
      { id: "janta", momento: "jantar", dias: [0, 1, 2, 3, 4], porcoes: 1, receita: "sopa" },
      { id: "janta-mesa", momento: "jantar", dias: [6], porcoes: 1, receita: "sopa", fimDeSemana: "A" },
      { id: "janta-junto", momento: "jantar", dias: [6], porcoes: 1, rodizio: ["sopa"], fimDeSemana: "B" },
    ];
    return c;
  };

  it("cardápio completo não tem erros", () => expect(validarCatalogo(completo())).toEqual([]));

  it("sem item de refeição na fase, o cardápio incompleto passa (o provisório da E5)", () => {
    expect(validarCatalogo(baseLista())).toEqual([]);
  });

  it("cardápio sem café ou almoço num dia, ou sem jantar fora da sexta", () => {
    const c = completo();
    const [cafe, almoco, janta] = c.cardapios[0].refeicoes;
    almoco.dias = [0, 1, 3, 4, 5, 6];
    cafe.dias = [1, 2, 3, 4, 5, 6];
    janta.dias = [0, 1, 2, 4];
    const e = validarCatalogo(c);
    expect(e).toContain('Cardápio "etapa-um": dia 2 sem almoco');
    expect(e).toContain('Cardápio "etapa-um": dia 0 sem cafe');
    expect(e).toContain('Cardápio "etapa-um": dia 3 sem jantar');
    expect(e.some((x) => x.includes("dia 5 sem jantar"))).toBe(false); // sexta: noite livre
  });

  it("no fim de semana, refeição de A não cobre B", () => {
    const c = completo();
    c.cardapios[0].refeicoes = c.cardapios[0].refeicoes.filter((r) => r.id !== "janta-junto");
    expect(validarCatalogo(c)).toEqual(['Cardápio "etapa-um": dia 6 sem jantar (fim de semana B)']);
  });

  it("item de refeição sem cardápio na fase", () => {
    const c = completo();
    c.cardapios = [];
    c.receitas = [];
    c.produtos = c.produtos.filter((p) => p.atributo !== "prato");
    expect(validarCatalogo(c)).toContain('Item "prato-pronto": fase "etapa-um" sem cardápio');
  });
});

describe("validarCatalogo: o objetivo por fase", () => {
  /** baseComTreino com uma segunda fase e o pêndulo, que o exemplo só proíbe na etapa um. */
  const duasFases = (): Catalogo => {
    const c = baseComTreino();
    c.fases[0].criteriosSaida = [{ id: "sair", descricao: "Sair.", tipo: "declarado" }];
    c.fases.push({ id: "etapa-dois", nome: "Etapa dois", descricao: "Depois.", atributos: ["medida"], itens: [], criteriosSaida: [] });
    c.instrucoes["i-pendulo"] = instrucaoCompleta();
    c.exercicios.push({ id: "pendulo", nome: "Pêndulo", instrucao: "i-pendulo", grupo: "quadril-tras" });
    c.treinos[0].exercicios[0].alternativas.push("pendulo");
    return c;
  };
  const RECUSA = 'Exercício "pendulo": contraria o objetivo (pêndulo só depois da etapa um)';

  it("o exemplo proíbe o pêndulo só na etapa um", () => {
    expect(PERFIL.contrariaObjetivo({ id: "pendulo", nome: "Pêndulo" }, "etapa-um")).not.toEqual([]);
    expect(PERFIL.contrariaObjetivo({ id: "pendulo", nome: "Pêndulo" }, "etapa-dois")).toEqual([]);
  });

  it("exercício proibido só na fase 1 passa num treino da fase 2 e é recusado num treino da fase 1", () => {
    const c = duasFases();
    expect(validarCatalogo(c)).toEqual([RECUSA]);
    c.treinos[0].fase = "etapa-dois";
    expect(validarCatalogo(c)).toEqual([]);
  });

  it("usado em treinos das duas fases, é recusado uma vez só", () => {
    const c = duasFases();
    c.treinos.push({ ...structuredClone(c.treinos[0]), id: "inf-b", fase: "etapa-dois" });
    expect(validarCatalogo(c)).toEqual([RECUSA]);
  });

  it("exercício que nenhum treino usa é conferido em todas as fases", () => {
    const c = duasFases();
    c.treinos[0].exercicios[0].alternativas = ["hip2"];
    c.treinos[0].fase = "etapa-dois";
    expect(validarCatalogo(c)).toEqual([RECUSA]);

    const chamadas: [string, string][] = [];
    validarCatalogo(c, { ...PERFIL, contrariaObjetivo: (e, fase) => (chamadas.push([e.id, fase]), []) });
    expect(chamadas.filter(([id]) => id === "pendulo").map(([, f]) => f).sort()).toEqual(["etapa-dois", "etapa-um"]);
    expect(chamadas.filter(([id]) => id === "hip2").map(([, f]) => f)).toEqual(["etapa-dois"]);
  });

  it("o treino da etapa três do exemplo usa o pêndulo, e o perfil de exemplo passa", () => {
    const usados = PERFIL.catalogo.treinos.filter((t) => t.fase === "etapa-tres").flatMap((t) => t.exercicios.flatMap((p) => [p.exercicio, ...p.alternativas]));
    expect(usados).toContain("pendulo");
    expect(validarPerfil(PERFIL)).toEqual([]);
  });
});

describe("validarPerfil: o que só o perfil sabe", () => {
  it("instrução órfã", () => {
    const p = comCatalogo((c) => (c.instrucoes["i-solta"] = instrucaoCompleta()));
    expect(validarPerfil(p)).toContain('Instrução "i-solta": órfã (nada aponta pra ela)');
    expect(validarCatalogo(p.catalogo, p)).toEqual([]); // G10: o validarCatalogo não acusa
  });

  it("instruções do perfil não são órfãs (medir, guias, instrucoesDeTela, posicoes.ordem)", () => {
    expect(validarPerfil(PERFIL).filter((e) => e.includes("órfã"))).toEqual([]); // i-registrar-fotos e i-registrar-fita do exemplo
    const p: Perfil = {
      ...comCatalogo((c) => {
        // guia e posição têm título (Task 5b); a instrução de tela, não
        for (const id of ["i-tela", "i-posicao-1", "i-posicao-2", "i-guia"]) c.instrucoes[id] = { ...instrucaoCompleta(), ...(id === "i-tela" ? {} : { titulo: `Título ${id}` }) };
        c.atributos[0].guias = ["i-guia"];
        // A instrução de tela do exemplo sai junto com o apontamento que a i-tela troca (senão fica órfã).
        delete c.instrucoes[PERFIL.instrucoesDeTela!.naoPerturbe];
      }),
      instrucoesDeTela: { naoPerturbe: "i-tela" },
      // As posições do exemplo continuam na ordem (senão ficam órfãs).
      posicoes: { ordem: [...PERFIL.posicoes!.ordem, "i-posicao-1", "i-posicao-2"], inicioMin: PERFIL.posicoes!.inicioMin, intervaloMin: 50 },
    };
    expect(validarPerfil(p)).toEqual([]);
  });

  it("campos novos do perfil apontando pra id que não existe", () => {
    const p: Perfil = {
      ...PERFIL,
      instrucoesDeTela: { naoPerturbe: "sumiu-a" },
      posicoes: { ordem: ["sumiu-b"], inicioMin: 400, intervaloMin: 50 },
      sono: { itemLuz: "sumiu-c" },
      lembretes: {
        padrao: { geral: true, porTipo: Object.fromEntries(["manha", "pausa", "treino", "pc", "ler", "medir"].map((t) => [t, { ligado: true }])) as never },
        itens: { pausa: "sumiu-d" },
        pausa: { inicio: "08:00", fim: "16:00" },
      },
    };
    const e = validarPerfil(p);
    expect(e).toContain('Perfil: instrucoesDeTela.naoPerturbe aponta pra "sumiu-a", que não existe');
    expect(e).toContain('Perfil: posicoes.ordem aponta pra "sumiu-b", que não existe');
    expect(e).toContain('Perfil: sono.itemLuz aponta pra "sumiu-c", que não existe');
    expect(e).toContain('Perfil: lembretes.itens.pausa aponta pra "sumiu-d", que não existe');
  });

  it("posições com ordem vazia ou intervalo que não anda dão erro (Tasks 11c/14c, revisão)", () => {
    const pos = PERFIL.posicoes!;
    expect(validarPerfil({ ...PERFIL, posicoes: { ...pos, intervaloMin: 0 } })).toContain("Perfil: posicoes.intervaloMin precisa ser maior que 0 (0)");
    expect(validarPerfil({ ...PERFIL, posicoes: { ...pos, intervaloMin: -5 } })).toContain("Perfil: posicoes.intervaloMin precisa ser maior que 0 (-5)");
    // Ordem vazia: as posições do exemplo ficam órfãs também, mas o erro próprio aparece.
    expect(validarPerfil({ ...PERFIL, posicoes: { ...pos, ordem: [] } })).toContain("Perfil: posicoes.ordem vazia");
  });

  it("rampa do sono com hora fora de HH:MM, passo que não anda ou dias fora de 1–7 dão erro (Tasks 11c/14c, revisão)", () => {
    const r = PERFIL.metas.sonoRampa!;
    const com = (mudar: Partial<typeof r>) => validarPerfil({ ...PERFIL, metas: { ...PERFIL.metas, sonoRampa: { ...r, ...mudar } } });
    expect(com({ inicio: "0:40" })).toContain('Perfil: metas.sonoRampa.inicio não é HH:MM ("0:40")');
    expect(com({ alvo: "24:10" })).toContain('Perfil: metas.sonoRampa.alvo não é HH:MM ("24:10")');
    expect(com({ inicio: "00:60" })).toContain('Perfil: metas.sonoRampa.inicio não é HH:MM ("00:60")');
    expect(com({ passoMin: 0 })).toContain("Perfil: metas.sonoRampa.passoMin precisa ser maior que 0 (0)");
    expect(com({ diasPraAvancar: 0 })).toContain("Perfil: metas.sonoRampa.diasPraAvancar precisa ser de 1 a 7 (0)");
    expect(com({ diasPraAvancar: 8 })).toContain("Perfil: metas.sonoRampa.diasPraAvancar precisa ser de 1 a 7 (8)");
    expect(com({ diasPraAvancar: 2.5 })).toContain("Perfil: metas.sonoRampa.diasPraAvancar precisa ser de 1 a 7 (2.5)");
    expect(com({ diasPraAvancar: 7, passoMin: 1, inicio: "23:59", alvo: "00:00" })).toEqual([]);
  });

  it("lembretes do exemplo passam; horas fora de HH:MM, janela que não anda e dia inválido dão erro (Task 22)", () => {
    expect(validarPerfil(PERFIL)).toEqual([]);
    const l = PERFIL.lembretes!;
    const com = (mudar: Partial<typeof l>) => validarPerfil({ ...PERFIL, lembretes: { ...l, ...mudar } });
    expect(com({ pausa: { ...l.pausa, inicio: "8:20" } })).toContain('Perfil: lembretes.pausa.inicio não é HH:MM ("8:20")');
    expect(com({ pausa: { ...l.pausa, fim: "24:00" } })).toContain('Perfil: lembretes.pausa.fim não é HH:MM ("24:00")');
    expect(com({ pausa: { ...l.pausa, fim: "08:20" } })).toContain(`Perfil: lembretes.pausa.fim (08:20) não vem depois de pausa.inicio (${l.pausa.inicio})`);
    expect(com({ pausa: { ...l.pausa, fimPorDia: { 5: "07:00" } } })).toContain(
      `Perfil: lembretes.pausa.fimPorDia.5 (07:00) não vem depois de pausa.inicio (${l.pausa.inicio})`,
    );
    expect(com({ pausa: { ...l.pausa, fimPorDia: { 7: "12:00" } } })).toContain("Perfil: lembretes.pausa.fimPorDia com dia da semana inválido (7)");
    expect(com({ horaPorDia: { treino: { 5: "3:30" } } })).toContain('Perfil: lembretes.horaPorDia.treino.5 não é HH:MM ("3:30")');
    // diasPorTipo (revisão da E6): dias de 0 a 6, sem repetir, e ao menos um.
    expect(com({ diasPorTipo: { manha: [1, 2, 3, 4, 5] } })).toEqual([]);
    expect(com({ diasPorTipo: { manha: [1, 7] } })).toContain("Perfil: lembretes.diasPorTipo.manha com dia da semana inválido (7)");
    expect(com({ diasPorTipo: { manha: [1, 1] } })).toContain("Perfil: lembretes.diasPorTipo.manha com dia repetido (1)");
    expect(com({ diasPorTipo: { manha: [] } })).toContain("Perfil: lembretes.diasPorTipo.manha vazio (o tipo nunca tocaria: desligue no padrão)");
    const porTipo = (t: keyof typeof l.padrao.porTipo, v: (typeof l.padrao.porTipo)["manha"]) => ({ ...l.padrao, porTipo: { ...l.padrao.porTipo, [t]: v } });
    expect(com({ padrao: porTipo("medir", { ligado: true, hora: "6:10" }) })).toContain('Perfil: lembretes.padrao.medir.hora não é HH:MM ("6:10")');
    expect(com({ padrao: porTipo("treino", { ligado: true }) })).toContain("Perfil: lembretes.padrao.treino ligado sem hora");
    // Desligado não precisa de hora nem de item.
    expect(com({ padrao: porTipo("treino", { ligado: false }) })).toEqual([]);
  });

  it("a pausa começa na mesma hora das posições, senão a troca da tela e a notificação discordam (Task 22)", () => {
    const l = PERFIL.lembretes!;
    expect(PERFIL.posicoes!.inicioMin).toBe(8 * 60 + 20);
    expect(l.pausa.inicio).toBe("08:20");
    expect(validarPerfil({ ...PERFIL, lembretes: { ...l, pausa: { ...l.pausa, inicio: "08:00" } } })).toContain(
      `Perfil: lembretes.pausa.inicio (08:00) difere do início das posições (08:20)`,
    );
  });

  it("lembrete ligado sem item no perfil dá erro: o tipo nunca tocaria (Task 22)", () => {
    const l = PERFIL.lembretes!;
    const { beber: _, ...semAgua } = l.itens;
    expect(validarPerfil({ ...PERFIL, lembretes: { ...l, itens: semAgua } })).toContain("Perfil: lembretes.padrao.beber ligado sem item em lembretes.itens");
    const desligado = { ...l.padrao, porTipo: { ...l.padrao.porTipo, beber: { ligado: false } } };
    expect(validarPerfil({ ...PERFIL, lembretes: { ...l, itens: semAgua, padrao: desligado } })).toEqual([]);
  });

  it("fase com revisarAoChegar e o perfil sem textos.revisarAoChegar", () => {
    expect(PERFIL.catalogo.fases.some((f) => f.revisarAoChegar)).toBe(true);
    expect(validarPerfil({ ...PERFIL, textos: { ...PERFIL.textos, revisarAoChegar: undefined } })).toContain("Perfil: texto de revisar ao chegar vazio");
    expect(validarPerfil({ ...PERFIL, textos: { ...PERFIL.textos, revisarAoChegar: " " } })).toContain("Perfil: texto de revisar ao chegar vazio");
    expect(validarPerfil({ ...PERFIL, textos: { ...PERFIL.textos, revisarAoChegar: "Olhar o segredo" } })).toContain(
      'Perfil: texto de revisar ao chegar expõe ("Olhar o segredo")',
    );
    // sem fase marcada, o texto não é exigido
    const semMarca = comCatalogo((c) => c.fases.forEach((f) => delete f.revisarAoChegar));
    expect(validarPerfil({ ...semMarca, textos: { ...PERFIL.textos, revisarAoChegar: undefined } })).toEqual([]);
  });

  it("instrução com praVoces e o perfil sem textos.praVoces", () => {
    const comPraVoces = comCatalogo((c) => (c.instrucoes["i-registrar-fita"].praVoces = "Uma de vocês segura a fita."));
    expect(validarPerfil(comPraVoces)).toEqual([]);
    expect(validarPerfil({ ...comPraVoces, textos: { ...PERFIL.textos, praVoces: " " } })).toContain('Perfil: texto de "pra vocês" vazio');
    expect(validarPerfil({ ...comPraVoces, textos: { ...PERFIL.textos, praVoces: undefined } })).toContain('Perfil: texto de "pra vocês" vazio');
    expect(validarPerfil({ ...comPraVoces, textos: { ...PERFIL.textos, praVoces: "Pro segredo" } })).toContain('Perfil: texto de "pra vocês" expõe ("Pro segredo")');
    // sem instrução com praVoces, o texto não é exigido
    const semPraVoces = comCatalogo((c) => Object.values(c.instrucoes).forEach((i) => delete i.praVoces));
    expect(validarPerfil({ ...semPraVoces, textos: { ...PERFIL.textos, praVoces: undefined } })).toEqual([]);
  });

  it("o exemplo traz as metas novas do motor, com números próprios", () => {
    expect(PERFIL.metas.sonoRampa).toBeDefined();
    expect(PERFIL.metas.vozHz).toBeDefined();
    expect(PERFIL.textos.praVoces?.trim()).toBeTruthy();
    expect(PERFIL.textos.revisarAoChegar?.trim()).toBeTruthy();
  });
});
