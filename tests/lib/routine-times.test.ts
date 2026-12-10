import { describe, it, expect } from "vitest";
import { buildDayRoutine } from "../../src/lib/today-routine";
import { resolveRoutineTime, resolverAlvoSono, itensAjustaveis, formatHora, blocosDaSemanaInteira } from "../../src/lib/routine-times";
import type { RoutineTimeOverrides } from "../../src/lib/routine-times";

// Segunda-feira: o dia completo de semana. Dia do ano ímpar (1) = sem barba,
// pra não interferir nos horários das refeições/dormir testados aqui.
const SEGUNDA = buildDayRoutine(1, 1);
const itens = SEGUNDA.blocks.flatMap((b) => b.items);
const acharItem = (id: string) => itens.find((i) => i.id === id)!;

describe("horários da rotina", () => {
  it("as refeições têm horário — era a queixa: 'não tem quando comer'", () => {
    expect(acharItem("cafe-marmita").defaultTime).toBeDefined();
    expect(acharItem("almoco").defaultTime).toBe("12:00");
    expect(acharItem("lanche-saida").defaultTime).toBe("15:30");
    expect(acharItem("jantar").defaultTime).toBe("20:15"); // spec 2026-11-19
  });

  it("a sequência da saída bate com o dia real: lanche, caminhada, treino, cães", () => {
    const tarde = SEGUNDA.blocks.find((b) => b.id === "tarde")!;
    expect(tarde.items.map((i) => i.id)).toEqual(["lanche-saida", "caminhada-trabalho", "treino", "caes"]);
    expect(tarde.items.map((i) => i.defaultTime)).toEqual(["15:30", "16:00", "17:00", "18:45"]);
  });

  it("o jantar vem antes do skincare da noite — ela chega do treino e come", () => {
    const noite = SEGUNDA.blocks.find((b) => b.id === "noite")!;
    const ids = noite.items.map((i) => i.id);
    expect(ids.indexOf("jantar")).toBeLessThan(ids.indexOf("skincare-noite"));
  });

  it("existe o item de dormir às 22h30", () => {
    expect(acharItem("dormir").defaultTime).toBe("22:30");
  });

  // Os dois lados da alternância: no dia ÍMPAR não há barba, então o loop
  // nunca via a única inserção de ordem que a barba (06:15, entre o
  // alongamento das 06:00 e o skincare das 06:25) representa.
  it("dentro de cada bloco, os itens com horário estão em ordem cronológica (dia sem barba e dia com barba)", () => {
    for (const diaDoAno of [1, 2]) {
      for (const bloco of buildDayRoutine(1, diaDoAno).blocks) {
        const horas = bloco.items.map((i) => i.defaultTime).filter(Boolean) as string[];
        expect({ diaDoAno, bloco: bloco.id, horas }).toEqual({ diaDoAno, bloco: bloco.id, horas: [...horas].sort() });
      }
    }
  });

  it("no dia par, a barba realmente entra no meio da manhã (senão o teste acima é trivial)", () => {
    const manha = buildDayRoutine(1, 2).blocks.find((b) => b.id === "manha")!;
    const ids = manha.items.map((i) => i.id);
    expect(ids).toContain("barba");
    expect(ids.indexOf("alongamento-manha")).toBeLessThan(ids.indexOf("barba"));
    expect(ids.indexOf("barba")).toBeLessThan(ids.indexOf("skincare-manha"));
  });

  it("no sábado, os itens com horário também estão em ordem cronológica", () => {
    const SABADO = buildDayRoutine(6, 1);
    for (const bloco of SABADO.blocks) {
      const horas = bloco.items.map((i) => i.defaultTime).filter(Boolean) as string[];
      expect({ bloco: bloco.id, horas }).toEqual({ bloco: bloco.id, horas: [...horas].sort() });
    }
  });

  it("no domingo, os itens com horário também estão em ordem cronológica", () => {
    const DOMINGO = buildDayRoutine(0, 1);
    for (const bloco of DOMINGO.blocks) {
      const horas = bloco.items.map((i) => i.defaultTime).filter(Boolean) as string[];
      expect({ bloco: bloco.id, horas }).toEqual({ bloco: bloco.id, horas: [...horas].sort() });
    }
  });

  // "descanso-domingo" não tem defaultTime de propósito (dia livre, sem hora
  // marcada) — então o teste de horários filtrados acima passaria mesmo se o
  // lanche fosse parar depois do descanso, porque sobraria um único horário
  // no array. Esta checagem cobre a posição real dos itens, não só as horas.
  it("no domingo, o lanche (com hora) vem antes do descanso (sem hora)", () => {
    const DOMINGO = buildDayRoutine(0, 1);
    const tarde = DOMINGO.blocks.find((b) => b.id === "tarde")!;
    const ids = tarde.items.map((i) => i.id);
    expect(ids.indexOf("lanche-saida")).toBeLessThan(ids.indexOf("descanso-domingo"));
  });

  it("nenhum horário padrão é inválido", () => {
    for (const i of itens) {
      if (i.defaultTime) expect(i.defaultTime).toMatch(/^([01]\d|2[0-3]):[0-5]\d$/);
    }
  });
});

describe("resolveRoutineTime", () => {
  it("usa o padrão quando não há ajuste", () => {
    expect(resolveRoutineTime(acharItem("jantar"), {})).toBe("20:15"); // spec 2026-11-19
  });

  it("o ajuste da usuária vence o padrão", () => {
    expect(resolveRoutineTime(acharItem("jantar"), { jantar: "19:45" })).toBe("19:45");
  });

  it("item sem horário nenhum continua sem horário", () => {
    expect(resolveRoutineTime(acharItem("agua"), {})).toBeUndefined();
  });

  it("ajuste em item sem horário padrão também vale", () => {
    expect(resolveRoutineTime(acharItem("agua"), { agua: "10:00" })).toBe("10:00");
  });
});

describe("itensAjustaveis", () => {
  it("lista só os itens que têm horário padrão, sem repetir id", () => {
    const lista = itensAjustaveis(SEGUNDA.blocks);
    expect(lista.length).toBeGreaterThan(0);
    expect(lista.every((i) => Boolean(i.defaultTime))).toBe(true);
    expect(new Set(lista.map((i) => i.id)).size).toBe(lista.length);
  });

  it("inclui as quatro refeições e o dormir", () => {
    const ids = itensAjustaveis(SEGUNDA.blocks).map((i) => i.id);
    for (const id of ["cafe-marmita", "almoco", "lanche-saida", "jantar", "dormir"]) {
      expect(ids).toContain(id);
    }
  });
});

// A tela de ajuste montava a lista só a partir de segunda-feira, então
// dança (17:30) e caminhada do sábado (18:15) nunca apareciam — apesar de
// terem horário e da spec dizer "todos ajustáveis".
describe("blocosDaSemanaInteira", () => {
  const ajustaveis = itensAjustaveis(blocosDaSemanaInteira("caminhada")).map((i) => i.id);

  it("cobre os itens de sábado, que têm horário e ficavam de fora", () => {
    expect(ajustaveis).toContain("danca-sabado");
  });

  it("continua cobrindo a barba, que só existe em dia do ano par", () => {
    expect(ajustaveis).toContain("barba");
  });

  it("todo item com horário padrão dos sete dias está ajustável", () => {
    for (let dow = 0; dow < 7; dow++) {
      for (const paridade of [1, 2]) {
        const faltando = buildDayRoutine(dow, paridade).blocks
          .flatMap((b) => b.items)
          .filter((i) => i.defaultTime && !ajustaveis.includes(i.id))
          .map((i) => i.id);
        expect({ dow, paridade, faltando }).toEqual({ dow, paridade, faltando: [] });
      }
    }
  });

  it("monta com o modo que recebe, não com o padrão", () => {
    const ids = (m: "carro" | "caminhada" | "esteira" | "pausada") => itensAjustaveis(blocosDaSemanaInteira(m)).map((i) => i.id);
    const alguma = ["carro", "esteira", "pausada"].some((m) => ids(m as "carro").join() !== ids("caminhada").join());
    expect(alguma).toBe(true);
  });

  it("não repete id — a lista vira um formulário, não pode ter dois campos do mesmo item", () => {
    expect(new Set(ajustaveis).size).toBe(ajustaveis.length);
  });

  it("mantém a ordem dos blocos e não perde nenhum", () => {
    expect(blocosDaSemanaInteira("caminhada").map((b) => b.id)).toEqual(["manha", "trabalho", "tarde", "noite", "semana"]);
  });
});

// Trava a regressão: o passeio dos cães tinha um único id ("caes") pros sete
// dias, com o sábado só vencendo o horário padrão (18:15 em vez de 16:40) via
// override no objeto — mas a tela de ajuste dedupava por id e mostrava uma
// linha só. Ajustar aquela linha reescrevia `routineTimes["caes"]` pros sete
// dias, inclusive sábado, e o passeio de 1h voltava a cair em cima da dança
// das 17h30 (o bug que o commit b8c6b30 tinha acabado de corrigir). A
// correção dá ids diferentes a cada um (`caes` na semana, `caes-fds` no fim
// de semana) — este teste prova que o ajuste de um não vaza pro outro.
describe("passeio dos cães — dia de semana e sábado têm ids (e ajustes) independentes", () => {
  it("ids diferentes por tipo de dia", () => {
    // Em dia de semana existem DOIS itens control:"walk" (a caminhada do
    // trabalho e os cães) — filtra pelo id do passeio dos cães especificamente,
    // que é o que este teste (e o bug histórico) tratam.
    const idDoPasseio = (dow: number) =>
      buildDayRoutine(dow, 1).blocks.flatMap((b) => b.items)
        // e desde 2026-09-23 o fim de semana tem os 5 km (`caminhada-fds`) também
        .find((i) => i.control === "walk" && i.id !== "caminhada-trabalho" && i.id !== "caminhada-fds")!.id;
    expect(idDoPasseio(3)).toBe("caes"); // quarta-feira
    expect(idDoPasseio(6)).toBe("caes-fds"); // sábado
    expect(idDoPasseio(0)).toBe("caes-fds"); // domingo
  });

  it("ajustar o horário do passeio de dia de semana NÃO muda o do sábado", () => {
    // A usuária adianta o passeio de segunda a sexta pra 17:00.
    const overrides: RoutineTimeOverrides = { caes: "17:00" };

    const passeioSemana = buildDayRoutine(3, 1).blocks.flatMap((b) => b.items).find((i) => i.id === "caes")!;
    const passeioSabado = buildDayRoutine(6, 1).blocks.flatMap((b) => b.items).find((i) => i.id === "caes-fds")!;

    expect(resolveRoutineTime(passeioSemana, overrides)).toBe("17:00");
    // O sábado continua no padrão (18:15, depois da dança) — o override da
    // semana não se aplica a ele porque o id é outro.
    expect(resolveRoutineTime(passeioSabado, overrides)).toBe("18:15");
  });

  it("e o inverso também vale: ajustar o sábado não muda o passeio de semana", () => {
    const overrides: RoutineTimeOverrides = { "caes-fds": "18:45" };

    const passeioSemana = buildDayRoutine(3, 1).blocks.flatMap((b) => b.items).find((i) => i.id === "caes")!;
    const passeioSabado = buildDayRoutine(6, 1).blocks.flatMap((b) => b.items).find((i) => i.id === "caes-fds")!;

    expect(resolveRoutineTime(passeioSabado, overrides)).toBe("18:45");
    expect(resolveRoutineTime(passeioSemana, overrides)).toBe("18:45");
  });
});

// Today.tsx e Vitalidade.tsx precisam do MESMO alvo de sono pra medir a mesma
// noite do mesmo jeito. Antes desta função, cada tela tinha sua própria cópia
// da resolução (uma lia o item ajustado, a outra tinha "22:30" fixo no
// código) — e as duas passaram a divergir sem nenhum teste acusando. Este
// teste trava a invariante que faz essa classe de bug impossível de voltar:
// para o MESMO dia e o MESMO override, resolverAlvoSono() dá sempre a mesma
// resposta, não importa qual tela chama.
describe("resolverAlvoSono — o alvo é o mesmo em qualquer tela que o pede", () => {
  it("sem ajuste, cai no padrão declarado no item 'dormir' (22:30)", () => {
    expect(resolverAlvoSono(buildDayRoutine(1, 1).blocks, {})).toBe("22:30");
    expect(resolverAlvoSono(buildDayRoutine(6, 1).blocks, {})).toBe("22:30");
  });

  it("com o ajuste da usuária, os blocos de QUALQUER dia da semana concordam entre si", () => {
    // Ela move o horário de dormir pra 23h. Segunda e sábado são dias com
    // blocos diferentes (tarde muda, noite não) — se a resolução dependesse
    // de algo além do item "dormir" e do override, esta comparação pegaria.
    const overrides: RoutineTimeOverrides = { dormir: "23:00" };
    const segunda = resolverAlvoSono(buildDayRoutine(1, 1).blocks, overrides);
    const sabado = resolverAlvoSono(buildDayRoutine(6, 1).blocks, overrides);
    const domingo = resolverAlvoSono(buildDayRoutine(0, 1).blocks, overrides);
    expect(segunda).toBe("23:00");
    expect(sabado).toBe(segunda);
    expect(domingo).toBe(segunda);
  });

  // Havia aqui um teste "simula as duas telas": ele chamava a MESMA função com
  // os MESMOS argumentos e afirmava que os dois resultados eram iguais — não
  // tinha como falhar, nem se as telas divergissem. A rede que vale contra
  // essa regressão é o smoke test da Vitalidade, que renderiza a página com
  // `routineTimes: { dormir: "23:15" }` e exige "Sono no alvo (23:15)" na
  // tela; o dia do ano varia sozinho ali, porque é o dia real de execução.

  it("o dia do ano não muda o alvo — a barba entra e sai da rotina, o item 'dormir' não", () => {
    // Dia do ano par acrescenta a barba ao bloco da manhã (ver isBarbaDay).
    // Se a resolução dependesse da POSIÇÃO do item em vez do id, um bloco a
    // mais deslocaria o resultado — este teste é o que pegaria isso.
    const overrides: RoutineTimeOverrides = { dormir: "22:45" };
    const comBarba = resolverAlvoSono(buildDayRoutine(3, 200).blocks, overrides);
    const semBarba = resolverAlvoSono(buildDayRoutine(3, 201).blocks, overrides);
    expect(comBarba).toBe("22:45");
    expect(semBarba).toBe(comBarba);
  });
});

describe("formatHora", () => {
  it("mostra hora cheia sem os minutos zerados", () => {
    expect(formatHora("19:00")).toBe("19h");
  });

  it("mostra os minutos quando existem", () => {
    expect(formatHora("16:40")).toBe("16h40");
  });

  it("preserva o zero à esquerda dos minutos", () => {
    expect(formatHora("06:05")).toBe("6h05");
  });
});
