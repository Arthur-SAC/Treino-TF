import { db } from "./db";
import { EXERCISES } from "../data/exercises-seed";
import { ALL_TEMPLATES } from "../data/all-templates";
import { MEDIDAS_PARTIDA } from "./objetivo";
import { hojeISO } from "./today-date";
import { faseDaContagem, FASES_ACEITAS_PADRAO, inicioDaFase, type FasesAceitas, type Trilha } from "./ofertas";
import { contarPraticasDaProgressao, contarPraticasFlex, contarPraticasPostura, contarPraticasRebolado } from "./practice-log-helpers";

// Exportadas (não apenas locais a seedDatabase) por uma razão concreta: seis
// vezes este projeto perdeu correções porque o conteúdo mudou no seed mas a
// versão não foi bumpada junto, e o teste de chegada (seeds-chegam-no-aparelho)
// não tinha como conferir que a versão que ele planta é a imediatamente
// anterior à atual — só tinha números escritos à mão, sem vínculo com o código.
// Exportar deixa o teste derivar "anterior = atual - 1" em vez de arriscar
// destoar do código de novo.
//
// v10: "Cardio zona 2" deixou de ser um item do fim do treino e passou a
// descrever a caminhada de 5 km do trabalho para casa — nome, descrição, erros
// comuns e dicas mudaram junto, e nada disso chega ao aparelho dela sem o bump.
// v9 (histórico, incorporado ao comentário acima do bloco): dois exercícios
// novos (carregamento-frontal, prancha-antirrotacao) completam o padrão de
// força pra levantar a noiva no colo — a dobradiça de quadril já existia,
// faltava carga à frente do corpo e core antirrotação.
// v10: o carregamento frontal parou de sugerir carregamento unilateral na
// variação difícil (halter pendurado na lateral = trapézio superior sob
// carga, o oposto do objetivo), subiu de exposureLevel 2 → 3, e os dois
// exercícios novos ganharam vídeo de demonstração.
// v11: nove exercícios da Chun-Li macia (coxa, braço, costas médias) e as categorias Pernas e Braços.
// v12: peito de cima progride — o catálogo para de mandar manter LEVE (auditoria 2026-09-23).
// v13: búlgaro com viés de glúteo; entra na quarta (entrega C, 2026-10-02).
// v14: cardio-zona2 vale pra caminhada e pra esteira (dívida da entrega E, 2026-10-02).
// v15: cardio leve pós-treino, acelerador da fase 1 (2026-11-04).
// v16: catálogo da Smartfit Jardins (aparelhos novos, incrementos de polia e máquina; a flexora em pé é com caneleira, sem aparelho).
// v17: explicação no formato fixo (execucao) em todo exercício e substituto do treino (2026-11-09).
// v18: hip thrust na máquina descrito recostada (dizia "Sentada") e vídeos dos aparelhos da Smartfit (2026-11-10).
export const EXERCISE_SEED_VERSION = 20;

// v10: os ciclos e a Fase de Entrada perderam o bloco de cardio final (ele
// virou a caminhada do trabalho) e as orientações foram reescritas.
// v11: o padrão de levantar (agachamento-goblet, carregamento-frontal,
// prancha-antirrotacao) entrou nos ciclos de variação/hipertrofia/
// refinamento/manutenção — por troca, não por soma, pra sessão não crescer.
// v12: o mesmo padrão entrou na ADAPTAÇÃO, que ela alcança em ~3 semanas —
// sem isso o padrão de levantar só chegaria nela daqui a ~48 sessões. A Fase
// de Entrada continua de fora de propósito (rampa de exposição).
// v13: fase 1 reescrita para a Chun-Li macia (3 inferiores + 2 superiores, abdutora 3x, braço e peito de cima).
// v14: nota do supino da hipertrofia concorda com a progressão do peito.
// v15: búlgaro com viés de glúteo; entra na quarta (entrega C, 2026-10-02).
// v16: nota do búlgaro na quarta da Entrada diz com que peso começar (revisão final da entrega C).
// v17: todo treino de déficit fecha com 15-20 min de cardio leve (2026-11-04).
// v18: Smartfit Jardins em todos os ciclos — Entrada, adaptação, variação,
// hipertrofia, refinamento e manutenção com os aparelhos dela e substituto por item.
// v19: a fase 1 vira a semana de 5 dias com aquecimento, preparação e alongamento
// (variação e adaptação; quadríceps 17 e peito 13 por semana).
export const TEMPLATE_SEED_VERSION = 19;

/** Migração única da Smartfit (recomeço na Entrada). */
export const SMARTFIT_MIGRATION = 1;
export const SEQUENCIA_MIGRATION = 1;
export const ROTINA_LINHA_MIGRACAO = 1;
/** Ela dirige até a academia (2026-12): quem estava em "caminhada" passa pra "carro". */
export const MODO_CARRO_MIGRACAO = 1;

export async function seedDatabase(): Promise<void> {
  const seeded = await db.settings.get("seeded");
  if (seeded?.value !== true) {
    await db.transaction("rw", db.exercises, db.workoutTemplates, db.settings, async () => {
      for (const ex of EXERCISES) {
        await db.exercises.put(ex);
      }
      for (const tpl of ALL_TEMPLATES) {
        await db.workoutTemplates.put(tpl);
      }
      await db.settings.put({ key: "seeded", value: true });
    });
  }

  // Migration pra contas existentes: marca templates antigos como adaptacao
  // e adiciona os novos ciclos.
  const cyclesSeeded = await db.settings.get("cyclesSeeded");
  if (cyclesSeeded?.value !== true) {
    await db.transaction("rw", db.exercises, db.workoutTemplates, db.settings, async () => {
      // Garante que os novos exercícios estejam presentes (pra contas existentes)
      for (const ex of EXERCISES) {
        const existing = await db.exercises.get(ex.id);
        if (!existing) {
          await db.exercises.put(ex);
        }
      }
      // Marca templates antigos como adaptacao (se não tiverem cycle setado)
      const existing = await db.workoutTemplates.toArray();
      for (const tpl of existing) {
        if (!tpl.cycle) {
          await db.workoutTemplates.update(tpl.id, { cycle: "adaptacao" });
        }
      }
      // Adiciona os novos ciclos (re-gravar os da Adaptação junto é inócuo:
      // mesmo id, mesmo conteúdo do seed)
      for (const tpl of ALL_TEMPLATES) {
        await db.workoutTemplates.put(tpl);
      }
      await db.settings.put({ key: "cyclesSeeded", value: true });
    });
  }

  // Re-seed de exercícios: as telas leem do IndexedDB, não do arquivo. Logo,
  // mudanças no conteúdo dos exercícios (nome, equipamento, descrição) só chegam
  // em contas existentes via este bloco. Bumpar EXERCISE_SEED_VERSION força um
  // put() de todos os exercícios — idempotente, não duplica (mesmo id sobrescreve).
  // Histórico das versões: ver o comentário junto à declaração de
  // EXERCISE_SEED_VERSION, no topo do arquivo.
  const exVersion = await db.settings.get("exerciseSeedVersion");
  if (((exVersion?.value as number) ?? 0) < EXERCISE_SEED_VERSION) {
    await db.transaction("rw", db.exercises, db.settings, async () => {
      for (const ex of EXERCISES) {
        const existing = await db.exercises.get(ex.id);
        await db.exercises.put({
          ...ex,
          videoUrl: existing?.videoUrl ?? ex.videoUrl,
          gifPath: existing?.gifPath ?? ex.gifPath,
        });
      }
      await db.settings.put({ key: "exerciseSeedVersion", value: EXERCISE_SEED_VERSION });
    });
  }

  // Re-seed de templates: mesma lógica. Quando o plano de treino muda (split
  // glúteo-prioritário, novo ciclo de manutenção), bumpar TEMPLATE_SEED_VERSION
  // re-grava todos os templates. put() sobrescreve os de mesmo id e adiciona os
  // novos (manutenção). Idempotente.
  // Histórico das versões: ver o comentário junto à declaração de
  // TEMPLATE_SEED_VERSION, no topo do arquivo.
  const tplVersion = await db.settings.get("templateSeedVersion");
  if (((tplVersion?.value as number) ?? 0) < TEMPLATE_SEED_VERSION) {
    await db.transaction("rw", db.workoutTemplates, db.settings, async () => {
      for (const tpl of ALL_TEMPLATES) {
        await db.workoutTemplates.put(tpl);
      }
      await db.settings.put({ key: "templateSeedVersion", value: TEMPLATE_SEED_VERSION });
    });
  }

  // Migração pontual: quem ainda não começou a treinar (nenhuma sessão
  // registrada) entra pela Fase de Entrada em vez da Adaptação, que estreava
  // com hip thrust de barra no primeiro dia.
  const ENTRADA_MIGRATION = 1;
  const migrated = await db.settings.get("entradaMigration");
  if (((migrated?.value as number) ?? 0) < ENTRADA_MIGRATION) {
    const sessoes = await db.workoutSessions.count();
    if (sessoes === 0) {
      await db.settings.put({ key: "activeCycle", value: "entrada-1" });
      await db.settings.put({ key: "cycleStartSessionCount", value: 0 });
    }
    await db.settings.put({ key: "entradaMigration", value: ENTRADA_MIGRATION });
  }

  // Migração pontual da Smartfit: ela trocou de academia e recomeça a
  // progressão pela primeira Entrada, com o histórico intacto.
  // cycleStartSessionCount = total atual → sessionsInCycle começa em 0 sem
  // apagar nada. O teto do prédio não vale na Smartfit.
  const smartfitFeita = await db.settings.get("smartfitMigration");
  if (((smartfitFeita?.value as number) ?? 0) < SMARTFIT_MIGRATION) {
    await db.settings.put({ key: "activeCycle", value: "entrada-1" });
    await db.settings.put({
      key: "cycleStartSessionCount",
      value: await db.workoutSessions.count(),
    });
    await db.settings.delete("tetoPredio");
    await db.settings.put({ key: "smartfitMigration", value: SMARTFIT_MIGRATION });
  }

  // Marco de início da sequência de dias úteis: o dia em que a migração roda.
  // Não reescreve um marco que já exista.
  const sequenciaFeita = await db.settings.get("sequenciaMigration");
  if (((sequenciaFeita?.value as number) ?? 0) < SEQUENCIA_MIGRATION) {
    const desde = await db.settings.get("sequenciaDesde");
    if (!desde || !desde.value) {
      await db.settings.put({ key: "sequenciaDesde", value: hojeISO() });
    }
    await db.settings.put({ key: "sequenciaMigration", value: SEQUENCIA_MIGRATION });
  }

  // Rotina em linha do tempo (2026-11-19): a fase de cada trilha só sobe quando
  // ela aceita. Sem esta migração, `fasesAceitas` = 1 empurraria de volta quem já
  // avançou. Grava a fase que a contagem atual já dá (nunca abaixo do que já há)
  // e abre o alongamento da noite, que agora é bloco dela (data existente fica).
  const rotinaLinhaFeita = await db.settings.get("rotinaLinhaMigracao");
  if (((rotinaLinhaFeita?.value as number) ?? 0) < ROTINA_LINHA_MIGRACAO) {
    const contagens: Record<Trilha, number> = {
      flexManha: await contarPraticasFlex("manha"),
      flexNoite: await contarPraticasFlex("noite"),
      pelvica: await contarPraticasDaProgressao(),
      rebolado: await contarPraticasRebolado(),
      postura: await contarPraticasPostura(hojeISO()),
    };
    const aceitasAntes = (await db.settings.get("fasesAceitas"))?.value as FasesAceitas | undefined;
    const fases: FasesAceitas = { ...FASES_ACEITAS_PADRAO };
    // `desde` = início da fase gravada: a contagem liberada continua igual à
    // crua pra quem já estava avançada (nada muda no dia dela).
    const desde: Record<Trilha, number> = { flexManha: 0, flexNoite: 0, pelvica: 0, rebolado: 0, postura: 0 };
    for (const t of Object.keys(fases) as Trilha[]) {
      fases[t] = Math.max(aceitasAntes?.[t] ?? 1, faseDaContagem(t, contagens[t]));
      desde[t] = inicioDaFase(t, fases[t]);
    }
    await db.settings.put({ key: "fasesAceitas", value: fases });
    await db.settings.put({ key: "fasesAceitasDesde", value: desde });
    const abertos = ((await db.settings.get("desbloqueios"))?.value as Record<string, string> | undefined) ?? {};
    if (!abertos["alongamento-noite"]) {
      await db.settings.put({ key: "desbloqueios", value: { ...abertos, "alongamento-noite": hojeISO() } });
    }
    await db.settings.put({ key: "rotinaLinhaMigracao", value: ROTINA_LINHA_MIGRACAO });
  }

  // Modo carro (2026-12-10): o padrão virou "carro". Quem tem "caminhada"
  // gravado (o padrão antigo) passa pra "carro" uma vez só; esteira e pausada
  // são escolha dela e ficam. Depois da marca, "A pé" escolhido à mão vale.
  const modoCarroFeito = await db.settings.get("modoCarroMigracao");
  if (((modoCarroFeito?.value as number) ?? 0) < MODO_CARRO_MIGRACAO) {
    const modoAtual = await db.settings.get("modoCaminhada");
    if (modoAtual?.value === "caminhada") await db.settings.put({ key: "modoCaminhada", value: "carro" });
    await db.settings.put({ key: "modoCarroMigracao", value: MODO_CARRO_MIGRACAO });
  }

  // Lembretes que ainda estão no padrão antigo passam pros horários da rotina
  // (auditoria 2026-09-23: 8h e 22h, com silêncio 22h-8h, nenhum tocava). Só
  // troca valor igual ao padrão antigo — o que ela ajustou fica.
  const ANTIGOS: Array<[string, unknown, unknown]> = [
    ["morningReminderTime", "08:00", "06:25"],
    ["eveningReminderTime", "22:00", "20:00"],
    ["workoutReminderTime", "18:00", "18:15"],
    // 2026-11: treino na Smart Fit às 17h; o aviso sai antes dela deixar o trabalho.
    ["workoutReminderTime", "18:15", "15:50"],
    // O skincare da noite sai de cima do jantar (20:00) pras 20:30.
    ["eveningReminderTime", "20:00", "20:30"],
    // 2026-11-19 (rotina em linha do tempo): o bloco do app começa 20:45, depois do
    // jantar com ela na chamada (20:15); o alongamento da noite vai pras 20:50.
    ["eveningReminderTime", "20:30", "20:45"],
    ["alongamentoNoiteTime", "21:30", "20:50"],
    ["hydrationGoalMl", 2000, 3000],
    ["quietHours", { from: "22:00", to: "08:00" }, { from: "22:30", to: "06:00" }],
  ];
  // Uma vez só: se depois ela escolher um valor antigo de propósito (é tudo
  // editável em Configurações), a próxima abertura não pode desfazer.
  const LEMBRETES_MIGRACAO = 3;
  const lembretesFeita = await db.settings.get("lembretesMigracao");
  if (((lembretesFeita?.value as number) ?? 0) < LEMBRETES_MIGRACAO) {
    for (const [key, antigo, novo] of ANTIGOS) {
      const atual = await db.settings.get(key);
      if (atual && JSON.stringify(atual.value) === JSON.stringify(antigo)) {
        await db.settings.put({ key, value: novo });
      }
    }
    await db.settings.put({ key: "lembretesMigracao", value: LEMBRETES_MIGRACAO });
  }

  // Quem já marcava a creatina antes do início ser gravado: o início é a
  // primeira marcação que já existe, não a próxima (as 2 semanas recomeçariam).
  const inicio = await db.settings.get("creatinaInicio");
  if (!inicio?.value) {
    const marcadas = (await db.routineChecks.toArray())
      .filter((c) => c.itemId === "creatina")
      .filter((c) => c.done)
      .map((c) => c.date)
      .sort();
    if (marcadas.length > 0) await db.settings.put({ key: "creatinaInicio", value: marcadas[0] });
  }

  await seedMedidasPartida();
}

/** Medição real de 13/05/2026, trazida de fora do app. Sem ao menos uma
 *  medição com cintura, `resolveGoal` cai em manutenção para sempre e nenhum
 *  marco de cintura dispara — o app fica inerte por falta de dado. Só semeia
 *  se ela ainda não tiver registrado nada: medição dela sempre vence.
 *
 *  A guarda de fato é a contagem de `db.measurements` (mais forte: cobre até
 *  medição que ela insira manualmente antes deste bloco rodar). A chave
 *  `medidasPartidaSeeded` abaixo não decide nada — é só o registro de
 *  execução, no mesmo estilo dos blocos vizinhos em `seedDatabase`. Ela é
 *  gravada nos dois caminhos (semeou ou não): "este bloco já rodou" é
 *  verdadeiro tanto quando a semeadura aconteceu quanto quando saiu cedo por
 *  já haver medição real — os dois são o mesmo fato para quem só quer saber
 *  se essa migração pontual já foi executada. */
export async function seedMedidasPartida(): Promise<void> {
  // A altura é dado dela igual ao resto, mas não mora em `measurements` — mora
  // em settings. Por isso ela é gravada ANTES da guarda de medição: quem já
  // tinha registrado alguma medida sairia cedo e continuaria com altura 0, e
  // com altura 0 `estimateBodyFatNavy` devolve null enquanto marcos e
  // horizontes afirmam uma % de gordura. "Dado dela sempre vence" continua
  // valendo — o que já estiver gravado não é tocado.
  const altura = await db.settings.get("heightCm");
  if (!altura?.value) {
    await db.settings.put({ key: "heightCm", value: Math.round(MEDIDAS_PARTIDA.alturaM * 100) });
  }

  const jaTem = await db.measurements.count();
  if (jaTem > 0) {
    await db.settings.put({ key: "medidasPartidaSeeded", value: true });
    return;
  }
  await db.measurements.add({
    date: MEDIDAS_PARTIDA.data,
    neckCm: MEDIDAS_PARTIDA.pescocoCm,
    shouldersCm: MEDIDAS_PARTIDA.ombrosCm,
    chestCm: MEDIDAS_PARTIDA.bustoCm,
    waistCm: MEDIDAS_PARTIDA.cinturaCm,
    hipCm: MEDIDAS_PARTIDA.quadrilCm,
    thighLeftCm: MEDIDAS_PARTIDA.coxaCm,
    thighRightCm: MEDIDAS_PARTIDA.coxaCm,
    armCm: MEDIDAS_PARTIDA.bracoCm,
    weightKg: MEDIDAS_PARTIDA.pesoKg,
  });
  await db.settings.put({ key: "medidasPartidaSeeded", value: true });
}
