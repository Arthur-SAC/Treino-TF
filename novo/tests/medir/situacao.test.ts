import { beforeEach, describe, expect, it } from "vitest";
import { PERFIL } from "@perfil";
import type { IdMedida, Vista } from "@/catalogo/tipos";
import { db } from "@/dados/banco";
import { lerEstado } from "@/dados/estado";
import { gravarFoto, VISTAS } from "@/dados/fotos";
import { gravarMedicao, semearPartida } from "@/dados/medicoes";
import { DIA_DE_MEDIR_PADRAO } from "@/medir/calendario";
import {
  adiar, despularFotos, medirAmanhaCedo, despularMedida, despularPesagem, gravarDiaDeMedir, lerDiaDeMedir, pesagemPulada, proximaMedicao, pularFotos,
  pularMedida, pularPesagem, situacaoDoDia,
} from "@/medir/situacao";

// Perfil de exemplo: partida qua 16/12/2026, cadência 7/21 → completo em 06/01 e 27/01/2027.
const [MASSA, V1, V2, V3] = PERFIL.medidas.ids; // massa, volta-cintura, volta-quadril, volta-ombro
const QUARTA = 3;
const QUINTA = 4;
const SEXTA = 5;
const SABADO = 6;
const DOMINGO = 0;

const medir = async (data: string, ...ids: IdMedida[]) => {
  for (const id of ids) await gravarMedicao(id, PERFIL.partida.medidas[id], data);
};
const fotografar = async (data: string, ...vistas: Vista[]) => {
  for (const v of vistas) await gravarFoto(data, v, new Blob([v]));
};
const completar = async (data: string) => {
  await medir(data, MASSA, V1, V2, V3);
  await fotografar(data, ...VISTAS);
};

beforeEach(async () => {
  db.close();
  await db.delete();
  await db.open();
  await semearPartida();
});

describe("situação do dia de medir", () => {
  it("na semana da partida está livre, com o próximo em 23/12", async () =>
    expect(await situacaoDoDia("2026-12-16")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2026-12-23" } }));
  it("23/12 sem pesar: pendente, começa pela pesagem, pode adiar", async () =>
    expect(await situacaoDoDia("2026-12-23")).toEqual({
      status: "pendente", ciclo: "2026-12-23", inicio: "2026-12-23", tipo: "pesagem", atrasado: false, podeAdiar: true,
      feito: { pesagem: false, pesagemPulada: false, fotos: [], fita: [], pulados: [], fotosPuladas: false },
      proxima: { etapa: "pesagem" },
    }));
  it("pesou: livre", async () => {
    await medir("2026-12-23", MASSA);
    expect((await situacaoDoDia("2026-12-23")).status).toBe("livre");
  });
  it("perdeu a quarta: na quinta continua pendente e atrasado", async () => {
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", ciclo: "2026-12-23", atrasado: true });
    await medir("2026-12-24", MASSA);
    expect((await situacaoDoDia("2026-12-24")).status).toBe("livre");
  });
  it("duas semanas sem abrir: pede só o ciclo vigente", async () =>
    expect(await situacaoDoDia("2026-12-31")).toMatchObject({ status: "pendente", ciclo: "2026-12-30", tipo: "pesagem" }));
  it("o peso da semana passada não vale pra esta", async () => {
    await medir("2026-12-23", MASSA);
    expect(await situacaoDoDia("2026-12-30")).toMatchObject({ status: "pendente", ciclo: "2026-12-30", proxima: { etapa: "pesagem" } });
  });
});

describe("retomada no completo (06/01)", () => {
  it("pesagem e frente feitas: faltam as outras fotos", async () => {
    await medir("2027-01-06", MASSA);
    await fotografar("2027-01-06", "frente");
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-06", inicio: "2027-01-06",
      proxima: { etapa: "fotos" }, feito: { pesagem: true, fotos: ["frente"] },
    });
  });
  it("na fita, segue a próxima da ordem", async () => {
    await medir("2027-01-06", MASSA, V1);
    await fotografar("2027-01-06", ...VISTAS);
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({ proxima: { etapa: "fita", medida: V2 }, feito: { fita: [V1] } });
  });
  it("as listas do feito vêm na ordem de medir, não na de gravar", async () => {
    await medir("2027-01-06", V2, V1);
    await fotografar("2027-01-06", "tras", "frente");
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({ feito: { fotos: ["frente", "tras"], fita: [V1, V2] } });
  });
  it("pular uma medida passa pra seguinte; tudo feito ou pulado libera", async () => {
    await medir("2027-01-06", MASSA, V1);
    await fotografar("2027-01-06", ...VISTAS);
    await pularMedida("2027-01-06", V2);
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({ proxima: { etapa: "fita", medida: V3 }, feito: { pulados: [V2] } });
    await medir("2027-01-06", V3);
    expect(await situacaoDoDia("2027-01-06")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2027-01-13" } });
  });
  it("pular as fotos passa pra fita", async () => {
    await medir("2027-01-06", MASSA);
    await pularFotos("2027-01-06");
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({ proxima: { etapa: "fita", medida: V1 }, feito: { fotosPuladas: true } });
  });
  it("despular (Desfazer) volta pra etapa, sem mexer no resto dos pulos", async () => {
    await medir("2027-01-06", MASSA);
    await pularFotos("2027-01-06");
    await pularMedida("2027-01-06", V1);
    await pularMedida("2027-01-06", V2);
    await despularMedida("2027-01-06", V1);
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({ proxima: { etapa: "fita", medida: V1 }, feito: { pulados: [V2], fotosPuladas: true } });
    await despularFotos("2027-01-06");
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({ proxima: { etapa: "fotos" }, feito: { pulados: [V2], fotosPuladas: false } });
  });
  it("pulos ao mesmo tempo não se perdem nem duplicam", async () => {
    await Promise.all([pularMedida("2027-01-06", V1), pularFotos("2027-01-06"), pularMedida("2027-01-06", V2), pularMedida("2027-01-06", V1)]);
    const r = await lerEstado<{ pulados: IdMedida[]; fotosPuladas: boolean } | null>("medir:2027-01-06", null);
    expect(r?.fotosPuladas).toBe(true);
    expect([...(r?.pulados ?? [])].sort()).toEqual([V1, V2].sort());
  });
});

describe("mensal perdida", () => {
  it("só pesou no dia do completo: na semana seguinte ainda é completo", async () => {
    await medir("2027-01-06", MASSA);
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-13", inicio: "2027-01-06", atrasado: false, proxima: { etapa: "pesagem" },
    });
  });
  it("parou no meio da fita: só o que falta é pedido", async () => {
    await medir("2027-01-06", MASSA, V1);
    await fotografar("2027-01-06", ...VISTAS);
    await medir("2027-01-13", MASSA);
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({
      status: "pendente", tipo: "completo", feito: { fotos: VISTAS, fita: [V1] }, proxima: { etapa: "fita", medida: V2 },
    });
    await medir("2027-01-13", V2, V3);
    expect((await situacaoDoDia("2027-01-13")).status).toBe("livre");
  });
  it("pulou uma medida e terminou o resto: a semana seguinte é só pesagem", async () => {
    await medir("2027-01-06", MASSA, V2, V3);
    await fotografar("2027-01-06", ...VISTAS);
    await pularMedida("2027-01-06", V1);
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({
      status: "pendente", tipo: "pesagem", ciclo: "2027-01-13", inicio: "2027-01-13", feito: { fotos: [], fita: [], pulados: [] },
    });
  });
  it("pulou as fotos e parou no meio: o pulo continua valendo", async () => {
    await medir("2027-01-06", MASSA, V1);
    await pularFotos("2027-01-06");
    await medir("2027-01-13", MASSA);
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({
      tipo: "completo", inicio: "2027-01-06", feito: { fotosPuladas: true }, proxima: { etapa: "fita", medida: V2 },
    });
  });
});

describe("sem balança (pular a pesagem)", () => {
  it("pular a pesagem da semana libera a trava e grava em medir:<ciclo>; despular (Desfazer) volta", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await pularPesagem("2026-12-23");
    expect(await situacaoDoDia("2026-12-24")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2026-12-30" } });
    expect(await lerEstado("medir:2026-12-23", null)).toMatchObject({ pesagemPulada: true });
    expect(await pesagemPulada("2026-12-23")).toBe(true);
    await despularPesagem("2026-12-23");
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", proxima: { etapa: "pesagem" }, feito: { pesagemPulada: false } });
    expect(await pesagemPulada("2026-12-23")).toBe(false);
  });
  it("no dia do completo, pular a pesagem segue pras fotos (o resto do ciclo ainda pede)", async () => {
    await pularPesagem("2027-01-06");
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({
      status: "pendente", tipo: "completo", proxima: { etapa: "fotos" }, feito: { pesagem: false, pesagemPulada: true },
    });
  });
  it("na mensal perdida, o pulo da pesagem vale pro ciclo, não pros pulos do completo", async () => {
    await medir("2027-01-06", MASSA, V1);
    await pularFotos("2027-01-06");
    await pularPesagem("2027-01-13");
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({
      tipo: "completo", inicio: "2027-01-06", feito: { fotosPuladas: true, pesagemPulada: true }, proxima: { etapa: "fita", medida: V2 },
    });
    expect(await lerEstado("medir:2027-01-06", null)).not.toMatchObject({ pesagemPulada: true });
  });
  it("o pulo de uma semana não vale pra seguinte", async () => {
    await pularPesagem("2026-12-23");
    expect(await situacaoDoDia("2026-12-30")).toMatchObject({ status: "pendente", ciclo: "2026-12-30", proxima: { etapa: "pesagem" } });
  });
});

describe("adiar", () => {
  it("uma vez: livre até amanhã; amanhã trava sem poder adiar", async () => {
    expect(await adiar("2026-12-23", "2026-12-23")).toBe(true);
    expect(await situacaoDoDia("2026-12-23")).toEqual({
      status: "livre", adiadoAte: "2026-12-24", proximo: { tipo: "pesagem", data: "2026-12-24" },
    });
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", podeAdiar: false });
    expect(await adiar("2026-12-23", "2026-12-24")).toBe(false);
    expect(await lerEstado("adiamento:2026-12-23", null)).toBe("2026-12-24");
  });
  it("dois toques juntos adiam uma vez só", async () =>
    expect((await Promise.all([adiar("2026-12-23", "2026-12-23"), adiar("2026-12-23", "2026-12-23")])).sort()).toEqual([false, true]));
  it("ignorarAdiamento: quem adiou pode medir no mesmo dia", async () => {
    await adiar("2026-12-23", "2026-12-23");
    expect(await situacaoDoDia("2026-12-23", { ignorarAdiamento: true })).toMatchObject({ status: "pendente", podeAdiar: false });
    await medir("2026-12-23", MASSA);
    expect(await situacaoDoDia("2026-12-23", { ignorarAdiamento: true })).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2026-12-30" } });
    expect(await situacaoDoDia("2026-12-23")).not.toHaveProperty("adiadoAte");
  });
  it("o adiamento vale só pro ciclo dele", async () => {
    await adiar("2026-12-23", "2026-12-23");
    expect(await situacaoDoDia("2026-12-30")).toMatchObject({ status: "pendente", ciclo: "2026-12-30", podeAdiar: true });
  });
});

describe("próxima medição", () => {
  it("depois de medir, não é hoje", async () => {
    await medir("2026-12-23", MASSA);
    expect(await proximaMedicao("2026-12-23")).toEqual({ tipo: "pesagem", data: "2026-12-30" });
  });
  it("adiada: a data do adiamento", async () => {
    await adiar("2026-12-23", "2026-12-23");
    expect(await proximaMedicao("2026-12-23")).toEqual({ tipo: "pesagem", data: "2026-12-24" });
  });
  it("pendente: o ciclo que falta, com o tipo da mensal em aberto", async () => {
    expect(await proximaMedicao("2026-12-24")).toEqual({ tipo: "pesagem", data: "2026-12-23" });
    expect(await proximaMedicao("2027-01-14")).toEqual({ tipo: "completo", data: "2027-01-13" });
  });
  it("sem ciclo vigente: a partir de hoje, no dia escolhido", async () => {
    await gravarDiaDeMedir(SEXTA, "2026-12-16");
    expect(await proximaMedicao("2026-12-16")).toEqual({ tipo: "pesagem", data: "2026-12-25" });
  });
});

describe("trocar o dia de medir", () => {
  it("sem registro, o padrão; gravado, o escolhido", async () => {
    expect(await lerDiaDeMedir()).toBe(DIA_DE_MEDIR_PADRAO);
    await gravarDiaDeMedir(0, "2026-12-16");
    expect(await lerDiaDeMedir()).toBe(0);
  });
  it("a semana ainda não medida passa pro dia novo", async () => {
    await gravarDiaDeMedir(SEXTA, "2026-12-23");
    expect(await lerEstado("diaDeMedirDesde", null)).toBe("2026-12-21");
    expect(await situacaoDoDia("2026-12-23")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2026-12-25" } });
  });
  it("não mediu e o dia novo já passou: pede hoje", async () => {
    await gravarDiaDeMedir(1, "2026-12-23");
    expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "pendente", ciclo: "2026-12-21", atrasado: true });
  });
  it("completo feito na quarta e trocado na quinta pra sexta: não refaz", async () => {
    await completar("2027-01-06");
    await gravarDiaDeMedir(SEXTA, "2027-01-07");
    expect(await lerEstado("diaDeMedirDesde", null)).toBe("2027-01-11");
    expect(await situacaoDoDia("2027-01-08")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2027-01-15" } });
    expect(await situacaoDoDia("2027-01-15")).toMatchObject({ status: "pendente", tipo: "pesagem" });
  });
  it("mudou de ideia de novo na mesma semana: continua sem refazer", async () => {
    await completar("2027-01-06");
    await gravarDiaDeMedir(SEXTA, "2027-01-07");
    await gravarDiaDeMedir(QUINTA, "2027-01-07");
    expect(await situacaoDoDia("2027-01-07")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2027-01-14" } });
  });
  it("mensal incompleta sobrevive à troca, com o que já foi feito e pulado", async () => {
    await medir("2027-01-06", MASSA, V1);
    await pularFotos("2027-01-06");
    await medir("2027-01-13", MASSA);
    await gravarDiaDeMedir(1, "2027-01-14");
    expect(await lerEstado("diaDeMedirDesde", null)).toBe("2027-01-04");
    expect(await situacaoDoDia("2027-01-14")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-11", inicio: "2027-01-04",
      feito: { pesagem: true, fita: [V1], fotosPuladas: true }, proxima: { etapa: "fita", medida: V2 },
    });
  });
  it("mensal incompleta, dia novo mais pra frente na mesma semana: o completo fica agendado pra ele", async () => {
    await medir("2027-01-06", MASSA);
    await gravarDiaDeMedir(SEXTA, "2027-01-07");
    expect(await situacaoDoDia("2027-01-07")).toEqual({ status: "livre", proximo: { tipo: "completo", data: "2027-01-08" } });
    expect(await situacaoDoDia("2027-01-08")).toMatchObject({ status: "pendente", tipo: "completo" });
  });
  it("quarta quase pronta → sexta: fotos e fita continuam feitas, só falta a última medida e o peso do ciclo novo", async () => {
    await medir("2027-01-06", MASSA, V1, V2);
    await fotografar("2027-01-06", ...VISTAS);
    await gravarDiaDeMedir(SEXTA, "2027-01-07");
    expect(await situacaoDoDia("2027-01-08")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-08", inicio: "2027-01-04",
      feito: { pesagem: false, fotos: VISTAS, fita: [V1, V2] }, proxima: { etapa: "pesagem" },
    });
    await medir("2027-01-08", MASSA);
    expect(await situacaoDoDia("2027-01-08")).toMatchObject({ proxima: { etapa: "fita", medida: V3 } });
    await medir("2027-01-08", V3);
    expect((await situacaoDoDia("2027-01-08")).status).toBe("livre");
  });
  it("a mesma mensal, trocada uma semana depois: continua faltando só a última medida", async () => {
    await medir("2027-01-06", MASSA, V1, V2);
    await fotografar("2027-01-06", ...VISTAS);
    await medir("2027-01-13", MASSA);
    await gravarDiaDeMedir(SEXTA, "2027-01-14");
    expect(await situacaoDoDia("2027-01-14")).toMatchObject({
      status: "pendente", tipo: "completo", inicio: "2027-01-04",
      feito: { pesagem: true, fotos: VISTAS, fita: [V1, V2] }, proxima: { etapa: "fita", medida: V3 },
    });
  });
  it("duas trocas seguidas (a segunda sem ciclo vigente): a mensal aberta e o que foi pulado continuam", async () => {
    await medir("2027-01-06", MASSA, V2);
    await pularMedida("2027-01-06", V1);
    await gravarDiaDeMedir(SEXTA, "2027-01-07");
    await gravarDiaDeMedir(SABADO, "2027-01-07");
    expect(await situacaoDoDia("2027-01-09")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-09", inicio: "2027-01-04", feito: { fita: [V2], pulados: [V1] },
    });
  });
  it("domingo atrasado medido na segunda: livre até o domingo seguinte", async () => {
    await gravarDiaDeMedir(DOMINGO, "2026-12-16");
    expect(await situacaoDoDia("2026-12-28")).toMatchObject({ status: "pendente", ciclo: "2026-12-27", atrasado: true });
    await medir("2026-12-28", MASSA);
    expect(await situacaoDoDia("2026-12-28")).toEqual({ status: "livre", proximo: { tipo: "pesagem", data: "2027-01-03" } });
    expect(await situacaoDoDia("2027-01-03")).toMatchObject({ status: "pendente", feito: { pesagem: false } });
  });
  it("domingo → quarta com a mensal aberta: continua de onde parou", async () => {
    await gravarDiaDeMedir(DOMINGO, "2026-12-16");
    await medir("2027-01-10", MASSA, V1);
    await fotografar("2027-01-10", ...VISTAS);
    await gravarDiaDeMedir(QUARTA, "2027-01-11");
    expect(await situacaoDoDia("2027-01-11")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-06", inicio: "2027-01-04",
      feito: { pesagem: true, fotos: VISTAS, fita: [V1] }, proxima: { etapa: "fita", medida: V2 },
    });
  });
  it("mensal fechada em semana anterior não volta com a troca", async () => {
    await completar("2027-01-06");
    await gravarDiaDeMedir(SEXTA, "2027-01-11");
    expect(await situacaoDoDia("2027-01-15")).toMatchObject({ status: "pendente", tipo: "pesagem", inicio: "2027-01-15" });
  });
  it("tocar no dia que já vale não apaga a pesagem atrasada", async () => {
    await gravarDiaDeMedir(QUARTA, "2026-12-28");
    expect(await situacaoDoDia("2026-12-28")).toMatchObject({ status: "pendente", ciclo: "2026-12-23" });
  });
});

describe("trocar o dia com a pesagem pulada", () => {
  it("completo de quarta sem balança, trocado na quinta pra sexta: a sexta não pede a pesagem de novo", async () => {
    await pularPesagem("2027-01-06");
    await gravarDiaDeMedir(SEXTA, "2027-01-07");
    expect(await situacaoDoDia("2027-01-08")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-08",
      feito: { pesagem: false, pesagemPulada: true }, proxima: { etapa: "fotos" },
    });
    expect(await pesagemPulada("2027-01-08")).toBe(true);
  });
  it("trocado pra um dia que já passou na mesma semana: o ciclo novo também já tem o pulo", async () => {
    await pularPesagem("2027-01-06");
    await gravarDiaDeMedir(1, "2027-01-06");
    expect(await situacaoDoDia("2027-01-06")).toMatchObject({
      status: "pendente", tipo: "completo", ciclo: "2027-01-04", feito: { pesagemPulada: true }, proxima: { etapa: "fotos" },
    });
  });
  it("o pulo não atravessa pra semana seguinte com a troca", async () => {
    await pularPesagem("2026-12-23");
    await gravarDiaDeMedir(SEXTA, "2026-12-23");
    expect(await situacaoDoDia("2027-01-01")).toMatchObject({ status: "pendente", ciclo: "2027-01-01", proxima: { etapa: "pesagem" } });
  });
});

describe("trocar o dia com a medição adiada", () => {
  it("dia novo já passado: livre até a data adiada; depois trava, sem poder adiar", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await gravarDiaDeMedir(1, "2026-12-23");
    expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "livre", adiadoAte: "2026-12-24" });
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", ciclo: "2026-12-21", podeAdiar: false });
    expect(await adiar("2026-12-21", "2026-12-24")).toBe(false);
  });
  it("dia novo mais pra frente: no dia dele trava sem outro adiamento", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await gravarDiaDeMedir(SEXTA, "2026-12-23");
    expect(await situacaoDoDia("2026-12-25")).toMatchObject({ status: "pendente", ciclo: "2026-12-25", podeAdiar: false });
  });
  it("duas trocas seguidas levam o adiamento junto", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await gravarDiaDeMedir(SEXTA, "2026-12-23");
    await gravarDiaDeMedir(1, "2026-12-23");
    expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "livre", adiadoAte: "2026-12-24" });
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", podeAdiar: false });
  });
  it("o ciclo da semana passada adiado pra amanhã também não trava hoje", async () => {
    await adiar("2026-12-23", "2026-12-28");
    await gravarDiaDeMedir(1, "2026-12-28");
    expect(await situacaoDoDia("2026-12-28")).toMatchObject({ status: "livre", adiadoAte: "2026-12-29" });
  });
  it("com a mensal aberta da semana anterior, adiar e trocar pra um dia à frente não rende 2º adiamento", async () => {
    await medir("2027-01-06", MASSA); // a completa de 06/01 ficou sem fotos e sem fita
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({ status: "pendente", tipo: "completo", inicio: "2027-01-06" });
    await adiar("2027-01-13", "2027-01-13");
    await gravarDiaDeMedir(SEXTA, "2027-01-13");
    expect(await situacaoDoDia("2027-01-13")).toMatchObject({ status: "livre", adiadoAte: "2027-01-14" });
    expect(await situacaoDoDia("2027-01-15")).toMatchObject({ status: "pendente", podeAdiar: false });
  });
  it("adiou, mediu e trocou: o ciclo da semana seguinte pode ser adiado", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await medir("2026-12-23", MASSA);
    await gravarDiaDeMedir(SEXTA, "2026-12-23");
    expect(await situacaoDoDia("2027-01-01")).toMatchObject({ status: "pendente", podeAdiar: true });
  });
});

describe("adiada e aberta de propósito", () => {
  it("pendente traz `adiadoAte` só enquanto o adiamento vale", async () => {
    await adiar("2026-12-23", "2026-12-23");
    expect(await situacaoDoDia("2026-12-23", { ignorarAdiamento: true })).toMatchObject({ status: "pendente", podeAdiar: false, adiadoAte: "2026-12-24" });
    const depois = await situacaoDoDia("2026-12-24");
    expect(depois).toMatchObject({ status: "pendente", podeAdiar: false });
    expect(depois).not.toHaveProperty("adiadoAte");
  });
});

describe("medir amanhã cedo (depois da manhã)", () => {
  it("solta só hoje, como adiado pra amanhã, sem gastar o adiamento", async () => {
    await medirAmanhaCedo("2026-12-23");
    expect(await situacaoDoDia("2026-12-23")).toMatchObject({ status: "livre", adiadoAte: "2026-12-24" });
    expect(await proximaMedicao("2026-12-23")).toEqual({ tipo: "pesagem", data: "2026-12-24" });
    // Por escolha, abre pendente e ainda pode adiar.
    expect(await situacaoDoDia("2026-12-23", { ignorarAdiamento: true })).toMatchObject({ status: "pendente", podeAdiar: true, adiadoAte: "2026-12-24" });
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "pendente", atrasado: true, podeAdiar: true });
  });
  it("depois de adiar uma vez, solta o dia seguinte também, e o adiamento continua gasto", async () => {
    await adiar("2026-12-23", "2026-12-23");
    await medirAmanhaCedo("2026-12-24");
    expect(await situacaoDoDia("2026-12-24")).toMatchObject({ status: "livre", adiadoAte: "2026-12-25" });
    expect(await situacaoDoDia("2026-12-25")).toMatchObject({ status: "pendente", podeAdiar: false });
  });
});
