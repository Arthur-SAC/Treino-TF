import { describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import { CATALOGO } from "@/catalogo";
import { horaDeHojeDaRampa, idLembrete, NUMERO_DO_TIPO, planejar } from "@/nativo/planejar";
import { JANELA_DIAS, PADRAO_LEMBRETES, type ConfigLembretes, type EstadoLembretes, type Lembrete, type TipoLembrete } from "@/nativo/tipos";
import { TEXTOS_LEMBRETE } from "@/nativo/textos";
import { posicaoDaVez } from "@/rotina/posicao";
import { rotaDoItem } from "@/rotina/rota-item";
import { situacaoDaRampa } from "@/rotina/sono";

// E6, Task 22: o planejador dos lembretes, com o perfil de exemplo (ids e horários do exemplo, nunca os dela).
// Relógio fixo: quarta-feira, 16/12/2026, 05:00.

const P = PERFIL.lembretes!;
const AGORA = new Date(2026, 11, 16, 5, 0);
const QUARTA = "2026-12-16";
const QUINTA = "2026-12-17";
const SEXTA = "2026-12-18";
const SABADO = "2026-12-19";
const DOMINGO = "2026-12-20";

const ESTADO: EstadoLembretes = {
  faseAtual: "etapa-um",
  feitosHoje: new Set(),
  feitosNaNoite: new Set(),
  treinouHoje: false,
  rampa: { inicio: null, noites: [] },
  proximoMedir: { tipo: "pesagem", data: "2026-12-23" },
};

const dois = (n: number) => String(n).padStart(2, "0");
const hm = (d: Date) => `${dois(d.getHours())}:${dois(d.getMinutes())}`;
const iso = (d: Date) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
const tipoDe = (l: Lembrete) => (Object.keys(NUMERO_DO_TIPO) as TipoLembrete[]).find((t) => NUMERO_DO_TIPO[t] === Math.floor(l.id / 1e8));
const doTipo = (ls: Lembrete[], tipo: TipoLembrete, dia?: string) => ls.filter((l) => tipoDe(l) === tipo && (dia === undefined || l.dia === dia));
const horas = (ls: Lembrete[]) => ls.map((l) => hm(l.quando));
const item = (id: string) => CATALOGO.itens.find((i) => i.id === id)!;
const minutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));
const hhmm = (m: number) => `${dois(Math.floor(m / 60))}:${dois(m % 60)}`;

/** As horas de `inicio + k × passo` até antes de `fim`. */
function grade(inicio: string, fim: string, passo: number): string[] {
  const out: string[] = [];
  for (let m = minutos(inicio) + passo; m < minutos(fim); m += passo) out.push(hhmm(m));
  return out;
}

function comTipo(tipo: TipoLembrete, mudar: Partial<ConfigLembretes["porTipo"][TipoLembrete]>): ConfigLembretes {
  return { ...PADRAO_LEMBRETES, porTipo: { ...PADRAO_LEMBRETES.porTipo, [tipo]: { ...PADRAO_LEMBRETES.porTipo[tipo], ...mudar } } };
}

const plano = (estado: Partial<EstadoLembretes> = {}, cfg = PADRAO_LEMBRETES, agora = AGORA) =>
  planejar(agora, cfg, { ...ESTADO, ...estado }, CATALOGO);

describe("planejar", () => {
  it("o exemplo tem item pra todo tipo que abre item, e o padrão vem do perfil", () => {
    // O padrão mesclado é o do perfil sem hora: hora na config é só ajuste explícito dela (carry da Task 22).
    expect(PADRAO_LEMBRETES.geral).toBe(P.padrao.geral);
    for (const t of Object.keys(NUMERO_DO_TIPO) as TipoLembrete[]) {
      expect(PADRAO_LEMBRETES.porTipo[t]).toEqual({ ligado: P.padrao.porTipo[t].ligado, intervaloMin: P.padrao.porTipo[t].intervaloMin });
    }
    for (const t of ["manha", "pausa", "pc", "ler", "beber", "lanchar"] as const) expect(CATALOGO.itens.some((i) => i.id === P.itens[t])).toBe(true);
  });

  it("geral desligado: nada", () => {
    expect(plano({}, { ...PADRAO_LEMBRETES, geral: false })).toEqual([]);
  });

  it("tipo desligado: só ele some", () => {
    const ls = plano({}, comTipo("manha", { ligado: false }));
    expect(doTipo(ls, "manha")).toEqual([]);
    expect(doTipo(ls, "pausa").length).toBeGreaterThan(0);
  });

  it("quarta: manhã na hora do padrão, pausas a cada intervalo dentro da janela, treino na hora do padrão, PC/leitura pela rampa", () => {
    const ls = plano();
    const manha = doTipo(ls, "manha", QUARTA);
    expect(horas(manha)).toEqual([P.padrao.porTipo.manha.hora]);
    expect(manha[0].titulo).toBe(item(P.itens.manha!).nome);
    expect(manha[0].corpo).toBe(item(P.itens.manha!).resumo);

    const pausas = doTipo(ls, "pausa", QUARTA);
    expect(horas(pausas)).toEqual(grade(P.pausa.inicio, P.pausa.fim, P.padrao.porTipo.pausa.intervaloMin!));
    expect(pausas.every((l) => l.titulo === TEXTOS_LEMBRETE.pausa.titulo && l.corpo.length > 0)).toBe(true);

    const treino = doTipo(ls, "treino", QUARTA);
    expect(horas(treino)).toEqual([P.padrao.porTipo.treino.hora]);
    const treinoDoDia = CATALOGO.treinos.find((t) => t.fase === "etapa-um" && t.diaSemana === 3)!;
    expect(treino[0].titulo).toBe(TEXTOS_LEMBRETE.treino.titulo);
    expect(treino[0].corpo).toBe(treinoDoDia.nome);

    // A rampa do exemplo começa depois da meia-noite: a noite de quarta toca já na quinta, de madrugada.
    const r = situacaoDaRampa(PERFIL.metas.sonoRampa!, null, QUARTA, []);
    const pc = doTipo(ls, "pc", QUARTA);
    expect(pc).toHaveLength(1);
    expect(hm(pc[0].quando)).toBe(r.pc);
    expect(iso(pc[0].quando)).toBe(minutos(r.pc) < 12 * 60 ? QUINTA : QUARTA);
    expect(pc[0].titulo).toBe(item(P.itens.pc!).nome);
    expect(pc[0].corpo).toBe(TEXTOS_LEMBRETE.pc.corpo(r.deitar));
    const ler = doTipo(ls, "ler", QUARTA);
    expect(ler).toHaveLength(1);
    expect(ler[0].titulo).toBe(item(P.itens.ler!).nome);
    expect(ler[0].corpo).toBe(TEXTOS_LEMBRETE.ler.corpo(r.deitar));
  });

  it("a rampa adiantada pelas noites feitas muda a hora do PC (e o planejador só lê a rampa)", () => {
    const rampa = PERFIL.metas.sonoRampa!;
    // Começou 3 semanas antes, todas cheias: três passos adiantados.
    const inicio = "2026-11-25";
    const noites = Array.from({ length: 21 }, (_, k) => iso(new Date(2026, 10, 25 + k)));
    const estado = { rampa: { inicio, noites } };
    const r = situacaoDaRampa(rampa, inicio, QUARTA, noites);
    expect(r.cumpridas).toBe(3);
    const pc = doTipo(plano(estado), "pc", QUARTA);
    expect(hm(pc[0].quando)).toBe(r.pc);
    expect(estado.rampa.noites).toHaveLength(21);
  });

  it("sexta: pausas só até fimPorDia, treino na horaPorDia da sexta, sem PC nem leitura (noite livre)", () => {
    const ls = plano();
    expect(horas(doTipo(ls, "pausa", SEXTA))).toEqual(grade(P.pausa.inicio, P.pausa.fimPorDia![5]!, P.padrao.porTipo.pausa.intervaloMin!));
    expect(horas(doTipo(ls, "treino", SEXTA))).toEqual([P.horaPorDia!.treino![5]]);
    expect(doTipo(ls, "pc", SEXTA)).toEqual([]);
    expect(doTipo(ls, "ler", SEXTA)).toEqual([]);
  });

  it("hora ajustada à mão vence a hora própria do dia", () => {
    const ls = plano({}, comTipo("treino", { hora: "18:05" }));
    expect(horas(doTipo(ls, "treino", SEXTA))).toEqual(["18:05"]);
    expect(horas(doTipo(ls, "treino", QUARTA))).toEqual(["18:05"]);
  });

  it("hora ajustada igual à do padrão também é ajuste: vale na sexta (nunca deduzida pela diferença do padrão)", () => {
    const igual = P.padrao.porTipo.treino.hora!;
    expect(igual).not.toBe(P.horaPorDia!.treino![5]);
    const ls = plano({}, comTipo("treino", { hora: igual }));
    expect(horas(doTipo(ls, "treino", SEXTA))).toEqual([igual]);
    // Sem ajuste (hora indefinida), a sexta segue a hora própria dela.
    expect(horas(doTipo(plano(), "treino", SEXTA))).toEqual([P.horaPorDia!.treino![5]]);
  });

  it("sábado e domingo: sem pausa e sem treino quando o catálogo não tem treino no dia", () => {
    const ls = plano();
    for (const dia of [SABADO, DOMINGO]) {
      expect(doTipo(ls, "pausa", dia)).toEqual([]);
      expect(doTipo(ls, "treino", dia)).toEqual([]);
      expect(doTipo(ls, "lanchar", dia)).toEqual([]);
      expect(doTipo(ls, "manha", dia)).toHaveLength(1); // o item da manhã é de todo dia
    }
    // Domingo à noite é véspera de dia útil: PC e leitura voltam.
    expect(doTipo(ls, "pc", DOMINGO)).toHaveLength(1);
  });

  it("o corpo da pausa diz a posição da vez pelo título da instrução, com o intervalo configurado", () => {
    const intervalo = 50;
    const ls = doTipo(plano({}, comTipo("pausa", { intervaloMin: intervalo })), "pausa", QUARTA);
    expect(horas(ls)).toEqual(grade(P.pausa.inicio, P.pausa.fim, intervalo));
    for (const l of ls) {
      const { agora } = posicaoDaVez({ ...PERFIL.posicoes!, intervaloMin: intervalo }, QUARTA, hm(l.quando));
      expect(l.corpo).toBe(TEXTOS_LEMBRETE.pausa.corpo(CATALOGO.instrucoes[agora].titulo!));
    }
    // As posições se alternam ao longo do dia.
    expect(new Set(ls.map((l) => l.corpo)).size).toBe(PERFIL.posicoes!.ordem.length);
  });

  it("item feito hoje não toca hoje, mas toca amanhã", () => {
    const ls = plano({ feitosHoje: new Set([P.itens.manha!, P.itens.beber!]) });
    expect(doTipo(ls, "manha", QUARTA)).toEqual([]);
    expect(doTipo(ls, "beber", QUARTA)).toEqual([]);
    expect(doTipo(ls, "manha", QUINTA)).toHaveLength(1);
    expect(doTipo(ls, "beber", QUINTA).length).toBeGreaterThan(0);
  });

  it("pausa é recorrente: marcar o item da pausa não cala as pausas que faltam no dia", () => {
    const ls = plano({ feitosHoje: new Set([P.itens.pausa!]) });
    expect(horas(doTipo(ls, "pausa", QUARTA))).toEqual(grade(P.pausa.inicio, P.pausa.fim, P.padrao.porTipo.pausa.intervaloMin!));
  });

  it("item da noite feito conta pela data da noite: marcado depois da meia-noite cala o resto da noite anterior", () => {
    // Quinta, 00:10: a noite ainda é a de quarta (hojeDaNoite), e o PC da noite de quarta (00:20) ainda vai tocar.
    const madrugada = new Date(2026, 11, 17, 0, 10);
    const antes = plano({}, PADRAO_LEMBRETES, madrugada);
    expect(doTipo(antes, "pc", QUARTA)).toHaveLength(1);
    const feito = plano({ feitosNaNoite: new Set([P.itens.pc!]) }, PADRAO_LEMBRETES, madrugada);
    expect(doTipo(feito, "pc", QUARTA)).toEqual([]);
    expect(doTipo(feito, "ler", QUARTA)).toHaveLength(1); // um lembrete por coisa (G7)
    expect(doTipo(feito, "pc", QUINTA)).toHaveLength(1);
    // O "feito hoje" do calendário (quinta) não cala a noite de quarta.
    expect(doTipo(plano({ feitosHoje: new Set([P.itens.pc!]) }, PADRAO_LEMBRETES, madrugada), "pc", QUARTA)).toHaveLength(1);
    // Luz apagada na noite: PC e leitura daquela noite calam.
    const luz = plano({ feitosNaNoite: new Set([PERFIL.sono!.itemLuz]) }, PADRAO_LEMBRETES, madrugada);
    expect(doTipo(luz, "pc", QUARTA)).toEqual([]);
    expect(doTipo(luz, "ler", QUARTA)).toEqual([]);
  });

  it("treinou hoje: o treino de hoje não toca", () => {
    const ls = plano({ treinouHoje: true });
    expect(doTipo(ls, "treino", QUARTA)).toEqual([]);
    expect(doTipo(ls, "treino", QUINTA)).toHaveLength(1);
  });

  it("item fora da fase atual não toca", () => {
    // Na etapa três não há treino na quarta.
    expect(doTipo(plano({ faseAtual: "etapa-tres" }), "treino", QUARTA)).toEqual([]);
    expect(plano({ faseAtual: "nao-existe" }).filter((l) => tipoDe(l) !== "medir")).toEqual([]);
  });

  it("rota de cada tipo com item é rotaDoItem do item; treino e medir montados pelo motor", () => {
    const ls = plano({ proximoMedir: { tipo: "pesagem", data: QUINTA } });
    for (const t of ["manha", "pausa", "pc", "ler", "beber", "lanchar"] as const) {
      const doT = doTipo(ls, t);
      expect(doT.length).toBeGreaterThan(0);
      expect(new Set(doT.map((l) => l.rota))).toEqual(new Set([rotaDoItem(item(P.itens[t]!))]));
    }
    expect(doTipo(ls, "treino", QUARTA)[0].rota).toBe("/treino/" + CATALOGO.treinos.find((t) => t.fase === "etapa-um" && t.diaSemana === 3)!.id);
    expect(doTipo(ls, "medir")[0].rota).toBe("/medir");
  });

  it("PC e leitura não tocam como duas notificações no mesmo minuto", () => {
    const ls = plano();
    expect(doTipo(ls, "pc").length).toBeGreaterThan(0);
    for (const pc of doTipo(ls, "pc")) {
      const ler = doTipo(ls, "ler", pc.dia);
      expect(ler).toHaveLength(1);
      expect(ler[0].quando.getTime() - pc.quando.getTime()).toBeGreaterThanOrEqual(60_000);
    }
  });

  it("sem o lembrete do PC (desligado ou feito), a leitura toca na hora do PC, sem os 5 min", () => {
    const r = situacaoDaRampa(PERFIL.metas.sonoRampa!, null, QUARTA, []);
    const desligado = doTipo(plano({}, comTipo("pc", { ligado: false })), "ler", QUARTA);
    expect(hm(desligado[0].quando)).toBe(r.pc);
    const madrugada = new Date(2026, 11, 17, 0, 10);
    const feito = doTipo(plano({ feitosNaNoite: new Set([P.itens.pc!]) }, PADRAO_LEMBRETES, madrugada), "ler", QUARTA);
    expect(hm(feito[0].quando)).toBe(r.pc);
    // Com o PC tocando, a leitura anda.
    expect(hm(doTipo(plano(), "ler", QUARTA)[0].quando)).not.toBe(r.pc);
  });

  it("lanche antes do treino nos dias do item, com a hora própria da sexta", () => {
    const ls = plano();
    expect(horas(doTipo(ls, "lanchar", QUARTA))).toEqual([P.padrao.porTipo.lanchar.hora]);
    expect(horas(doTipo(ls, "lanchar", SEXTA))).toEqual([P.horaPorDia!.lanchar![5]]);
    const l = doTipo(ls, "lanchar", QUARTA)[0];
    expect(l.titulo).toBe(item(P.itens.lanchar!).nome);
    expect(l.corpo).toBe(item(P.itens.lanchar!).resumo);
  });

  it("água: a cada intervalo dentro da janela, todo dia do item, abrindo o item", () => {
    const ls = plano();
    const passo = P.padrao.porTipo.beber.intervaloMin!;
    expect(horas(doTipo(ls, "beber", QUARTA))).toEqual(grade(P.pausa.inicio, P.pausa.fim, passo));
    expect(horas(doTipo(ls, "beber", SEXTA))).toEqual(grade(P.pausa.inicio, P.pausa.fimPorDia![5]!, passo));
    expect(doTipo(ls, "beber", SABADO).length).toBeGreaterThan(0);
    const l = doTipo(ls, "beber", QUARTA)[0];
    expect(l.titulo).toBe(item(P.itens.beber!).nome);
    expect(l.corpo).toBe(item(P.itens.beber!).resumo);
  });

  // Revisão da E6 (decisão dela, 2026-12-19): nos dias em que a pausa toca, a água vai junto no aviso da pausa, sem
  // notificação própria. Sem pausa no dia (fim de semana), pausa desligada ou fora da fase: a água toca sozinha.
  describe("beberNaPausa", () => {
    const JUNTOS = { ...P, beberNaPausa: true };
    const comJuntos = (estado: Partial<EstadoLembretes> = {}, cfg = PADRAO_LEMBRETES) => planejar(AGORA, cfg, { ...ESTADO, ...estado }, CATALOGO, JUNTOS);

    it("dia com pausa: a água não toca sozinha e o texto da pausa lembra a água", () => {
      const ls = comJuntos();
      expect(doTipo(ls, "beber", QUARTA)).toEqual([]);
      expect(doTipo(ls, "beber", SEXTA)).toEqual([]);
      const pausas = doTipo(ls, "pausa", QUARTA);
      expect(horas(pausas)).toEqual(grade(P.pausa.inicio, P.pausa.fim, P.padrao.porTipo.pausa.intervaloMin!));
      const passo = P.padrao.porTipo.pausa.intervaloMin!;
      const pos = PERFIL.posicoes!;
      for (const l of pausas) {
        const { agora } = posicaoDaVez({ ...pos, intervaloMin: passo }, QUARTA, hm(l.quando));
        expect(l.corpo).toBe(TEXTOS_LEMBRETE.pausa.comAgua(TEXTOS_LEMBRETE.pausa.corpo(CATALOGO.instrucoes[agora].titulo!)));
      }
    });

    it("dia sem pausa (sábado e domingo): a água toca sozinha, com o texto do item", () => {
      const ls = comJuntos();
      for (const dia of [SABADO, DOMINGO]) {
        expect(doTipo(ls, "pausa", dia)).toEqual([]);
        const agua = doTipo(ls, "beber", dia);
        expect(agua.length, dia).toBeGreaterThan(0);
        expect(agua[0].corpo).toBe(item(P.itens.beber!).resumo);
      }
    });

    it("pausa desligada: a água volta a tocar sozinha no dia útil", () => {
      const ls = comJuntos({}, comTipo("pausa", { ligado: false }));
      expect(doTipo(ls, "pausa")).toEqual([]);
      expect(horas(doTipo(ls, "beber", QUARTA))).toEqual(grade(P.pausa.inicio, P.pausa.fim, P.padrao.porTipo.beber.intervaloMin!));
    });

    it("água desligada ou já feita hoje: a pausa não fala de água (amanhã volta)", () => {
      const semAgua = comJuntos({}, comTipo("beber", { ligado: false }));
      expect(doTipo(semAgua, "pausa", QUARTA).length).toBeGreaterThan(0);
      expect(doTipo(semAgua, "pausa", QUARTA).every((l) => !l.corpo.includes(TEXTOS_LEMBRETE.pausa.comAgua("")))).toBe(true);
      const feita = comJuntos({ feitosHoje: new Set([P.itens.beber!]) });
      expect(doTipo(feita, "beber")).toEqual(doTipo(feita, "beber").filter((l) => l.dia === SABADO || l.dia === DOMINGO));
      expect(doTipo(feita, "pausa", QUARTA).every((l) => !l.corpo.includes(TEXTOS_LEMBRETE.pausa.comAgua("")))).toBe(true);
      expect(doTipo(feita, "pausa", QUINTA).every((l) => l.corpo.includes(TEXTOS_LEMBRETE.pausa.comAgua("")))).toBe(true);
    });

    it("sem a opção no perfil, nada muda: a água toca sozinha também no dia útil", () => {
      expect(doTipo(plano(), "beber", QUARTA).length).toBeGreaterThan(0);
    });
  });

  // Revisão da E6: um tipo pode tocar só em alguns dias da semana, mesmo com o item todo dia (a manhã dela só de
  // segunda a sexta: o guia do sono manda dormir mais no fim de semana).
  it("diasPorTipo: o tipo só toca nos dias dados; os outros tipos não mudam", () => {
    const so = { ...P, diasPorTipo: { manha: [1, 2, 3, 4, 5] } };
    const ls = planejar(AGORA, PADRAO_LEMBRETES, ESTADO, CATALOGO, so);
    expect(doTipo(ls, "manha", SABADO)).toEqual([]);
    expect(doTipo(ls, "manha", DOMINGO)).toEqual([]);
    expect(horas(doTipo(ls, "manha", QUINTA))).toEqual([P.padrao.porTipo.manha.hora]);
    // sem diasPorTipo, a manhã do exemplo toca no fim de semana (o item é de todo dia)
    expect(doTipo(plano(), "manha", SABADO).length).toBe(item(P.itens.manha!).dias.includes(6) ? 1 : 0);
    expect(doTipo(ls, "beber", SABADO)).toEqual(doTipo(plano(), "beber", SABADO));
    // vale também pro treino e o medir (tipos sem item)
    const semTreinoNaSexta = { ...P, diasPorTipo: { treino: [1, 2, 3, 4], medir: [1] } };
    const t = planejar(AGORA, PADRAO_LEMBRETES, { ...ESTADO, proximoMedir: { tipo: "pesagem", data: QUARTA } }, CATALOGO, semTreinoNaSexta);
    expect(doTipo(t, "treino", SEXTA)).toEqual([]);
    expect(doTipo(t, "medir").every((l) => new Date(l.quando).getDay() === 1)).toBe(true);
  });

  it("medir: toca na hora do padrão no dia de proximoMedir e todo dia depois, até medir; o corpo diz 'Em jejum, antes do café'", () => {
    const ls = doTipo(plano({ proximoMedir: { tipo: "completo", data: SEXTA } }), "medir");
    // Até a borda da janela: quarta que vem, 05:00, vem antes das 06:10.
    expect(ls.map((l) => l.dia)).toEqual([SEXTA, SABADO, DOMINGO, "2026-12-21", "2026-12-22"]);
    expect(new Set(horas(ls))).toEqual(new Set([P.padrao.porTipo.medir.hora]));
    expect(ls[0].corpo).toBe("Em jejum, antes do café");
    expect(ls[0].titulo).toBe(TEXTOS_LEMBRETE.medir.titulo.completo);
    expect(doTipo(plano({ proximoMedir: { tipo: "pesagem", data: SEXTA } }), "medir")[0].titulo).toBe(TEXTOS_LEMBRETE.medir.titulo.pesagem);
  });

  it("medir: sem proximoMedir (o banco falhou ao ler), nenhum lembrete de medir, nunca um palpite", () => {
    expect(doTipo(plano({ proximoMedir: null }), "medir")).toEqual([]);
    expect(doTipo(plano(), "manha").length).toBeGreaterThan(0);
  });

  it("medir: proximoMedir no passado (pendente atrasada) toca hoje, não no passado", () => {
    const ls = doTipo(plano({ proximoMedir: { tipo: "pesagem", data: "2026-12-09" } }), "medir");
    expect(ls[0].dia).toBe(QUARTA);
    expect(ls.every((l) => l.quando.getTime() > AGORA.getTime())).toBe(true);
  });

  it("nada no passado e nada além de 7 dias", () => {
    const meioDia = new Date(2026, 11, 16, 12, 0);
    const ls = plano({ proximoMedir: { tipo: "pesagem", data: QUARTA } }, PADRAO_LEMBRETES, meioDia);
    expect(ls.length).toBeGreaterThan(0);
    expect(ls.every((l) => l.quando.getTime() > meioDia.getTime())).toBe(true);
    expect(ls.every((l) => l.quando.getTime() <= meioDia.getTime() + JANELA_DIAS * 86_400_000)).toBe(true);
    expect(doTipo(ls, "manha", QUARTA)).toEqual([]); // 06:40 já passou
    expect(JANELA_DIAS).toBe(7);
  });

  it("sai ordenado por quando e depois por id", () => {
    const ls = plano();
    const ordenado = [...ls].sort((a, b) => a.quando.getTime() - b.quando.getTime() || a.id - b.id);
    expect(ls).toEqual(ordenado);
  });

  it("ids estáveis: planejar duas vezes dá os mesmos ids; todos < 2^31 e sem repetição", () => {
    const a = plano().map((l) => l.id);
    const b = plano().map((l) => l.id);
    expect(a).toEqual(b);
    expect(new Set(a).size).toBe(a.length);
    expect(a.every((id) => Number.isInteger(id) && id > 0 && id < 2 ** 31)).toBe(true);
    // Reagendar uma hora depois mantém o id de quem continua no plano.
    const depois = new Set(plano({}, PADRAO_LEMBRETES, new Date(2026, 11, 16, 6, 0)).map((l) => l.id));
    const quinta = plano().filter((l) => l.dia === QUINTA);
    expect(quinta.every((l) => depois.has(l.id))).toBe(true);
  });

  it("idLembrete: tipo · aammdd · sequência", () => {
    expect(idLembrete("pausa", new Date(2026, 11, 16, 9, 0), 3)).toBe(226121603);
    expect(idLembrete("lanchar", new Date(2099, 11, 31), 99)).toBeLessThan(2 ** 31);
  });

  it("intervalo de pausa 0 ou < 30 vira 30 (não trava, não estoura o seq)", () => {
    for (const intervaloMin of [0, 10, -5, Number.NaN]) {
      const ls = doTipo(plano({}, comTipo("pausa", { intervaloMin })), "pausa", QUARTA);
      expect(horas(ls)).toEqual(grade(P.pausa.inicio, P.pausa.fim, 30));
    }
    const agua = doTipo(plano({}, comTipo("beber", { intervaloMin: 0 })), "beber", QUARTA);
    expect(horas(agua)).toEqual(grade(P.pausa.inicio, P.pausa.fim, 30));
  });

  it("hora apagada (string vazia) usa o padrão", () => {
    const ls = plano({}, comTipo("manha", { hora: "" }));
    expect(horas(doTipo(ls, "manha", QUARTA))).toEqual([P.padrao.porTipo.manha.hora]);
    const torta = plano({}, comTipo("manha", { hora: "25:99" }));
    expect(horas(doTipo(torta, "manha", QUARTA))).toEqual([P.padrao.porTipo.manha.hora]);
  });
});

// Task 24, revisão: a tela de /ajustes mostra a hora de PC e leitura pela mesma regra do planejador.
describe("horaDeHojeDaRampa", () => {
  const hoje = (agora: Date, estado: Partial<EstadoLembretes> = {}, cfg = PADRAO_LEMBRETES) =>
    horaDeHojeDaRampa(agora, cfg, { ...ESTADO, ...estado }, CATALOGO);
  const NOITE_QUARTA = new Date(2026, 11, 16, 20, 0);

  it("bate com o que o planejador agenda pra noite de hoje", () => {
    const ls = planejar(NOITE_QUARTA, PADRAO_LEMBRETES, ESTADO, CATALOGO);
    expect(hoje(NOITE_QUARTA)).toEqual({ pc: horas(doTipo(ls, "pc", QUARTA))[0], ler: horas(doTipo(ls, "ler", QUARTA))[0] });
  });

  it("sexta à noite (fora dos dias dos itens): nada toca", () => {
    expect(hoje(new Date(2026, 11, 18, 20, 0))).toEqual({ pc: null, ler: null });
  });

  it("PC já marcado: o PC não toca e a leitura fica na hora da rampa, sem os 5 min", () => {
    const r = situacaoDaRampa(PERFIL.metas.sonoRampa!, null, QUARTA, []);
    const semPc = hoje(NOITE_QUARTA, { feitosNaNoite: new Set([P.itens.pc!]), feitosHoje: new Set([P.itens.pc!]) });
    expect(semPc).toEqual({ pc: null, ler: r.pc });
    expect(hoje(NOITE_QUARTA).ler).not.toBe(r.pc);
  });

  it("desligado ou geral desligado: não toca", () => {
    expect(hoje(NOITE_QUARTA, {}, comTipo("ler", { ligado: false })).ler).toBeNull();
    expect(hoje(NOITE_QUARTA, {}, { ...PADRAO_LEMBRETES, geral: false })).toEqual({ pc: null, ler: null });
  });
});
