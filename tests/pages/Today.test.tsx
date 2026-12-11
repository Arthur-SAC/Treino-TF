import { describe, it, expect, beforeEach, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { db } from "../../src/lib/db";
import { INITIAL_PLAN } from "../../src/data/meal-plan-seed";
import { Today } from "../../src/pages/Today";

// Estes testes olham as mecânicas dos itens; o teto de 30 min da noite tira do
// dia o que não cabe no rodízio (spec 2026-11-19) e tem os próprios testes
// (tests/lib/noite-rodizio.test.ts). Aqui o bloco da noite fica inteiro.
vi.mock("../../src/lib/noite", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/lib/noite")>();
  return { ...real, ajustarNoite: (r: unknown) => r };
});
import { desbloquearTudo } from "../helpers/desbloquear";
import { hojeISO } from "../../src/lib/today-date";
import { variantDoDia } from "../../src/lib/meal-plan";
import { RECOMECO_DATA } from "../../src/lib/objetivo";
import {
  ATE_ROTACAO,
  ATE_FASE_3,
  SESSOES_DE_SOLTURA,
  ROTACAO,
  OFERTA_VITALIDADE,
  pelvicDoDia,
  rotuloPelvicoDoDia,
} from "../../src/lib/pelvic-progression";

// Sexta e sábado a noite é livre (today-routine.ts, noiteLivre): Postura e
// assoalho pélvico saem do Hoje. Estes testes falavam do dia útil e quebravam
// toda sexta; a data fica presa numa quarta.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 9, 9, 0) });
});
afterEach(() => {
  vi.useRealTimers();
});

beforeEach(async () => {
  await db.routineChecks.clear();
  await db.dailyLog.clear();
  await db.settings.clear();
  await db.mealPlans.clear();
  await db.meals.clear();
  await db.measurements.clear();
  await db.settings.put({ key: "activeCycle", value: "adaptacao" });
  await db.mealPlans.add({ ...INITIAL_PLAN });
  // Estes testes olham as mecânicas, não o nível (ver hoje-niveis.test.tsx).
  await desbloquearTudo();
});

describe("Today (backbone)", () => {
  // Spec 2026-11-19: os blocos (Manhã, No trabalho, Noite) viraram uma linha
  // do tempo só, com o que vale o dia todo em cima.
  it("renderiza a rotina do dia numa linha do tempo", async () => {
    render(<MemoryRouter><Today /></MemoryRouter>);
    expect(await screen.findByRole("list", { name: "Linha do tempo" })).toBeInTheDocument();
    expect(screen.getByText("O dia todo")).toBeInTheDocument();
    expect(await screen.findByText("Dormir")).toBeInTheDocument();
  });

  it("o item Postura leva pra sequência do dia e mostra a duração", async () => {
    render(<MemoryRouter><Today /></MemoryRouter>);
    // Spec 2026-11-19: abre a sequência na frente do Hoje; o botão diz qual.
    const botao = await screen.findByRole("button", { name: /Postura · \d+ min/ });
    expect(botao.getAttribute("data-sequencia")).toMatch(/^(corporal-caminhada|corporal-oito-quadril)$/);
  });

  it("não mostra Seu tempo nem Diário (saíram do Hoje; ficam no Progresso)", async () => {
    render(<MemoryRouter><Today /></MemoryRouter>);
    await screen.findByText("Dormir");
    expect(screen.queryByText(/Seu tempo/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Diário/i)).not.toBeInTheDocument();
  });

  // O alvo do sono era a constante "22:30" na tela, enquanto o horário do item
  // é ajustável em /hoje/horarios: mudar pra 23h fazia a linha dizer "23h" e o
  // subtítulo continuar prometendo "alvo 22:30".
  it("o alvo do sono acompanha o horário ajustado do item Dormir", async () => {
    await db.settings.put({ key: "routineTimes", value: { dormir: "23:00" } });
    render(<MemoryRouter><Today /></MemoryRouter>);
    expect(await screen.findByText(/alvo 23:00/)).toBeInTheDocument();
    expect(screen.queryByText(/alvo 22:30/)).not.toBeInTheDocument();
  });

  // Antes era um item só com contador "3 de 6". Ela pediu caixinha por horário
  // em 2026-08-19: contador diz quantas faltam, caixinha diz QUAIS — e é isso
  // que serve no meio do expediente.
  it("cada micro-pausa é uma linha com caixinha própria", async () => {
    const ehFimDeSemana = [0, 6].includes(new Date().getDay());
    render(<MemoryRouter><Today /></MemoryRouter>);
    await screen.findByText("Água");

    if (ehFimDeSemana) {
      expect(screen.queryAllByText("Micro-pausa")).toHaveLength(0);
      return;
    }
    // Expediente 7h-16h a cada 90 min = 6 pausas.
    expect(screen.getAllByText("Micro-pausa")).toHaveLength(6);
    // Cada uma com o próprio horário, no formato que o app usa ("7h", "8h30").
    for (const hora of ["7h", "8h30", "10h", "11h30", "13h", "14h30"]) {
      expect(screen.getByText(hora)).toBeInTheDocument();
    }
    expect(screen.getAllByRole("checkbox", { name: /marcar Micro-pausa/i })).toHaveLength(6);
  });

  it("abre a receita da refeição direto no Hoje (sem ir pra outra aba)", async () => {
    render(<MemoryRouter><Today /></MemoryRouter>);
    const cafe = await screen.findByRole("button", { name: "Café · montar marmita" });
    fireEvent.click(cafe);
    // a receita do café do dia abre no próprio card. Desde 2026-12-10 cada dia
    // útil tem o seu café, então o alimento esperado é o do café de hoje (era
    // "Cuscuz de milho" fixo, quando o mesmo café valia todo dia).
    const cafeDeHoje = variantDoDia(INITIAL_PLAN.slots[0].variants, new Date(`${hojeISO()}T12:00:00`).getDay())!;
    const primeiro = cafeDeHoje.foods[0].name.split(" (")[0];
    expect((await screen.findAllByText(new RegExp(primeiro, "i"))).length).toBeGreaterThan(0);
  });

  it("com partida medida, mostra o card Seu ritmo", async () => {
    await db.measurements.clear();
    await db.settings.put({ key: "heightCm", value: 173 });
    await db.measurements.add({ date: RECOMECO_DATA, weightKg: 96, waistCm: 99, neckCm: 40 });
    render(<MemoryRouter><Today /></MemoryRouter>);
    expect(await screen.findByText("Seu ritmo")).toBeInTheDocument();
  });
});

// O item pélvico do Hoje prometia "· 5 min" e "Invisível, dá pra fazer
// sentada" com os dois textos cravados em today-routine.ts — falsos na maior
// parte dos dias, já que a rotina tem sequências de 3 a 7 min e nem todas dão
// pra fazer sentada. Agora os dois derivam da sequência que a progressão
// devolve. Estes testes olham a TELA, não a função: é ali que a promessa é
// feita à usuária.
describe("Today: o item de assoalho pélvico não promete o que a sequência não cumpre", () => {
  /** `n` práticas pélvicas concluídas — é o que move a fase da progressão. */
  async function comPraticas(n: number): Promise<void> {
    await db.practiceLogs.clear();
    for (let i = 0; i < n; i++) {
      await db.practiceLogs.add({
        date: hojeISO(),
        sequenceId: "pelvic-identificacao",
        completed: true,
      });
    }
  }

  it("na fase 1 mostra a duração da identificação (5 min), e diz que é deitada", async () => {
    await comPraticas(0);
    render(<MemoryRouter><Today /></MemoryRouter>);
    expect(await screen.findByText("Assoalho pélvico · 5 min")).toBeInTheDocument();
    expect(screen.getByText(/deitada, precisa de chão/i)).toBeInTheDocument();
  });

  it("na fase 4 mostra a duração da sequência daquele dia — 3 min, não 5", async () => {
    // 17 práticas = primeiro dia da rotação, que começa no Kegel rápido (3 min).
    await comPraticas(17);
    render(<MemoryRouter><Today /></MemoryRouter>);
    expect(await screen.findByText("Assoalho pélvico · 3 min")).toBeInTheDocument();
    expect(screen.queryByText("Assoalho pélvico · 5 min")).not.toBeInTheDocument();
  });

  // Antes esta varredura ia de n=0 a n=25 (26 renders completos da tela, cada
  // um com `await`) — cara por construção, e é a causa raiz do timeout
  // intermitente deste caso quando a suíte inteira roda em paralelo (passa
  // isolado, falha sob contenção). A varredura EXAUSTIVA de pelvicDoDia já
  // existe e é barata na camada de biblioteca
  // (`tests/lib/pelvic-progression.test.ts`, "a rotação do Hoje nunca serve
  // nenhuma sequência de OFERTA_VITALIDADE", n=0..200 sem nenhum render). O
  // papel do teste de TELA não é repetir essa varredura — é provar que a
  // ligação entre `pelvicDoDia` e o link renderizado está certa: que o `href`
  // reflete a sequência resolvida em cada fase, e depois que o
  // `useLiveQuery` liquida.
  //
  // Amostra as fronteiras de cada fase (onde um erro de "off-by-one" na
  // ligação apareceria) mais UMA VOLTA INTEIRA da rotação — não só o primeiro
  // item dela. Testado por mutação: inserir "pelvic-start-stop" no MEIO de
  // `ROTACAO` (não na ponta) passava verde com uma amostra que só olhava o
  // primeiro item + um valor alto — só falhou depois de cobrir a volta
  // inteira. Uma volta é o mínimo que garante pegar uma reinserção em
  // qualquer posição do array, e ainda assim é ~6 renders em vez dos ~20 que
  // a varredura antiga gastava só na fase 4. Tudo derivado das constantes
  // exportadas, nunca escrito à mão — se o tamanho das fases ou da rotação
  // mudar, a amostra acompanha.
  // O corte onde a soltura começa: é o PRIMEIRO valor da fase 2, não o último
  // da fase 1 (a fase 1 vai até `ateSoltura - 1`). O array abaixo sempre usou
  // as duas coisas certas — quem estava errado era o comentário daqui.
  const ateSoltura = ATE_FASE_3 - SESSOES_DE_SOLTURA;
  const AMOSTRAS_DE_FRONTEIRA = [
    0, ateSoltura - 1, // primeiro e último da fase 1
    ateSoltura, ATE_FASE_3 - 1, // primeiro e último da fase 2 (soltura)
    ATE_FASE_3, ATE_ROTACAO - 1, // primeiro e último da fase 3 (Kegel/alternância)
    // Uma volta inteira da fase 4: cobre toda posição da rotação, não só a
    // primeira.
    ...Array.from({ length: ROTACAO.length }, (_, i) => ATE_ROTACAO + i),
    // Bem depois de várias voltas — prova que o módulo da rotação não quebra
    // ao repetir.
    ATE_ROTACAO + ROTACAO.length * 7 + 3,
  ];

  it("nunca abre uma sequência de OFERTA_VITALIDADE, em nenhuma fase", async () => {
    // Se qualquer prática levasse o item a apontar pro start-stop, pro
    // preparo pra receber ou pra sequência pré-prazer, o link do Hoje diria
    // isso — às 10h, no trabalho.
    //
    // O `await` do subtítulo NÃO é decoração. A contagem de práticas vem de um
    // `useLiveQuery`, que resolve depois do primeiro render: sem esperar, o
    // `findByRole("link")` casava no primeiro paint, quando `pelvicFeitas` é
    // `undefined` e a tela ainda mostra a FASE 1 — e passaria verde mesmo com
    // uma sequência da Vitalidade reinserida na rotação. O subtítulo esperado
    // é o sinal de que o estado liquidou — ele difere do subtítulo da fase 1
    // em toda iteração, inclusive dentro da fase 1, porque carrega o contador.
    for (const n of AMOSTRAS_DE_FRONTEIRA) {
      await comPraticas(n);
      const { unmount } = render(<MemoryRouter><Today /></MemoryRouter>);

      const esperado = rotuloPelvicoDoDia(pelvicDoDia(n));
      await screen.findByText(esperado.subtitle);

      // Spec 2026-11-19: o item abre a sequência na frente; o botão diz qual.
      const botao = await screen.findByRole("button", { name: /assoalho pélvico/i });
      const destino = botao.getAttribute("data-sequencia") ?? "";
      for (const id of OFERTA_VITALIDADE) {
        expect({ n, destino }).not.toEqual({ n, destino: id });
      }
      unmount();
    }
  });

// Revisão da auditoria (2026-09-23): concluir a sequência do alongamento,
// assoalho ou rebolado tem que marcar o item do Hoje sozinho. Os itens não têm
// `control`, e a sequência "do dia" muda no instante em que a prática entra
// (a contagem sobe) — por isso vale qualquer prática da trilha, hoje.
describe("prática concluída marca o item do Hoje", () => {
  it("alongamento da noite aparece marcado depois de uma prática da trilha hoje", async () => {
    await db.practiceLogs.clear();
    await db.practiceLogs.add({ date: hojeISO(), sequenceId: "flexibilidade-intima", completed: true } as never);
    render(<MemoryRouter><Today /></MemoryRouter>);
    await waitFor(() => {
      const box = screen.getAllByRole("checkbox").find((c) => /^marcar Alongamento noite/.test(c.getAttribute("aria-label") ?? ""));
      expect(box?.getAttribute("aria-checked")).toBe("true");
    });
  });

  it("prática de outro dia não marca", async () => {
    await db.practiceLogs.clear();
    await db.practiceLogs.add({ date: "2020-01-01", sequenceId: "flexibilidade-intima", completed: true } as never);
    render(<MemoryRouter><Today /></MemoryRouter>);
    // Spec 2026-11-19: a noite agora tem itens dela sempre visíveis, então o título "Noite"
    // aparece antes dos desbloqueios chegarem do banco — espera o item em si.
    await waitFor(() => {
      const box = screen.getAllByRole("checkbox").find((c) => /^marcar Alongamento noite/.test(c.getAttribute("aria-label") ?? ""));
      expect(box?.getAttribute("aria-checked")).toBe("false");
    });
  });
});
});
