import { PERFIL } from "@perfil";
import { cicloVigente, DIA_DE_MEDIR_PADRAO, proximoDiaDeMedir, ultimoDiaCompleto } from "@/medir/calendario";
import { formatar, formatarDelta, validarValor } from "@/medir/valor";

describe("valor digitado (faixas e salto dela)", () => {
  it("520 kg pede confirmação por estar fora da faixa", () =>
    expect(validarValor("peso", 520, 95.5)).toEqual({ ok: false, motivo: "fora-da-faixa", mensagem: "520 kg está fora do esperado pra peso (35–250 kg). Confere?" }));
  it("cintura de 10 cm pede confirmação", () => expect(validarValor("cinturaFina", 10)).toMatchObject({ ok: false, motivo: "fora-da-faixa" }));
  it("955 em vez de 95,5 cai fora da faixa", () => expect(validarValor("peso", 955, 95.5).ok).toBe(false));
  it("salto de peso acima de 3 kg mostra o anterior", () =>
    expect(validarValor("peso", 91, 95.5)).toEqual({ ok: false, motivo: "salto", mensagem: "Da última vez foi 95,5 kg. 91 kg é uma diferença de 4,5 kg. Confere?" }));
  it("salto de 6 cm no quadril pede confirmação", () => expect(validarValor("quadril", 118, 112).ok).toBe(false));
  it("variação normal passa", () => {
    expect(validarValor("peso", 94.8, 95.5)).toEqual({ ok: true });
    expect(validarValor("quadril", 111, 112)).toEqual({ ok: true });
  });
  it("sem anterior só confere a faixa", () => expect(validarValor("peso", 120)).toEqual({ ok: true }));
  it("formata em pt-BR", () => {
    expect(formatar(95.5, "kg")).toBe("95,5 kg");
    expect(formatar(102, "cm")).toBe("102 cm");
    expect(formatarDelta(94.8 - 95.5, "kg")).toBe("▼ 0,7 kg");
    expect(formatarDelta(1, "cm")).toBe("▲ 1 cm");
  });
});

describe("calendário de medir dela (partida 16/12/2026, completo a cada 28 dias)", () => {
  it("a partida é numa quarta e a cadência é de 7 e 28 dias", () => {
    expect(PERFIL.partida.data).toBe("2026-12-16");
    expect(DIA_DE_MEDIR_PADRAO).toBe(3);
    expect(PERFIL.metas.cadencia).toEqual({ pesoDias: 7, fitaEFotosDias: 28 });
  });
  it("na semana da partida não há ciclo vigente", () => {
    expect(cicloVigente("2026-12-16", 3)).toBeNull();
    expect(cicloVigente("2026-12-22", 3)).toBeNull();
  });
  it("23/12 é pesagem; dois dias depois o ciclo ainda é o de 23/12", () => {
    expect(cicloVigente("2026-12-23", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" });
    expect(cicloVigente("2026-12-25", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" });
  });
  it("13/01/2027 é completo, 28 dias depois da partida", () => expect(cicloVigente("2027-01-13", 3)).toEqual({ tipo: "completo", data: "2027-01-13" }));
  it("o próximo é inclusivo e atravessa o ano", () => {
    expect(proximoDiaDeMedir("2026-12-23", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" });
    expect(proximoDiaDeMedir("2027-01-07", 3)).toEqual({ tipo: "completo", data: "2027-01-13" });
    expect(proximoDiaDeMedir("2026-12-16")).toEqual({ tipo: "pesagem", data: "2026-12-23" });
  });
  it("domingo pertence à semana que começou na segunda anterior", () => {
    expect(proximoDiaDeMedir("2026-12-16", 0)).toEqual({ tipo: "pesagem", data: "2026-12-27" });
    expect(cicloVigente("2027-01-17", 0)).toEqual({ tipo: "completo", data: "2027-01-17" });
  });
  it("trocar o dia não desloca o mês", () => expect(cicloVigente("2027-01-15", 5)).toEqual({ tipo: "completo", data: "2027-01-15" }));
  it("último completo", () => {
    expect(ultimoDiaCompleto("2027-01-20", 3)).toBe("2027-01-13");
    expect(ultimoDiaCompleto("2027-01-12", 3)).toBeNull();
  });
});
