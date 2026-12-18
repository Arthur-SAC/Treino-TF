import { PERFIL } from "@perfil";
import { cicloVigente, DIA_DE_MEDIR_PADRAO, proximoDiaDeMedir, ultimoDiaCompleto } from "@/medir/calendario";
import { diaSemana } from "@/rotina/data";

// Perfil de exemplo: partida 2026-12-16 (quarta), cadência 7/21 → a cada 3ª semana é completo.
describe("calendário de medir", () => {
  it("o padrão é o dia da semana da partida", () => {
    expect(DIA_DE_MEDIR_PADRAO).toBe(diaSemana(PERFIL.partida.data));
    expect(DIA_DE_MEDIR_PADRAO).toBe(3);
  });
  it("na semana da partida não há ciclo vigente", () => {
    expect(cicloVigente("2026-12-16", 3)).toBeNull();
    expect(cicloVigente("2026-12-22", 3)).toBeNull();
  });
  it("23/12 é pesagem", () => expect(cicloVigente("2026-12-23", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" }));
  it("dois dias depois, o ciclo vigente ainda é 23/12", () => expect(cicloVigente("2026-12-25", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" }));
  it("06/01/2027 é completo, 21 dias depois da partida", () => {
    expect(cicloVigente("2027-01-06", 3)).toEqual({ tipo: "completo", data: "2027-01-06" });
    expect(cicloVigente("2027-01-12", 3)).toEqual({ tipo: "completo", data: "2027-01-06" });
    expect(cicloVigente("2027-01-13", 3)).toEqual({ tipo: "pesagem", data: "2027-01-13" });
  });
  it("o próximo é inclusivo", () => {
    expect(proximoDiaDeMedir("2026-12-16", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" });
    expect(proximoDiaDeMedir("2026-12-23", 3)).toEqual({ tipo: "pesagem", data: "2026-12-23" });
  });
  it("o próximo atravessa o ano", () => expect(proximoDiaDeMedir("2026-12-31", 3)).toEqual({ tipo: "completo", data: "2027-01-06" }));
  it("com uma só data, usa o dia padrão", () => expect(proximoDiaDeMedir("2026-12-16")).toEqual({ tipo: "pesagem", data: "2026-12-23" }));
  it("domingo pertence à semana que começou na segunda anterior", () => {
    expect(proximoDiaDeMedir("2026-12-16", 0)).toEqual({ tipo: "pesagem", data: "2026-12-27" });
    expect(cicloVigente("2027-01-10", 0)).toEqual({ tipo: "completo", data: "2027-01-10" });
  });
  it("trocar o dia não desloca o ciclo", () => expect(cicloVigente("2027-01-08", 5)).toEqual({ tipo: "completo", data: "2027-01-08" }));
  it("último completo", () => {
    expect(ultimoDiaCompleto("2027-01-13", 3)).toBe("2027-01-06");
    expect(ultimoDiaCompleto("2027-01-05", 3)).toBeNull();
    expect(ultimoDiaCompleto("2027-01-06", 3)).toBe("2027-01-06");
  });

  describe("desde (dia de medir trocado)", () => {
    it("ignora o dia agendado anterior a ele", () => {
      expect(cicloVigente("2027-01-08", 3, "2027-01-07")).toBeNull();
      expect(cicloVigente("2027-01-14", 3, "2027-01-07")).toEqual({ tipo: "pesagem", data: "2027-01-13" });
    });
    it("o próximo pula pra frente até a data", () => {
      expect(proximoDiaDeMedir("2027-01-05", 3, "2027-01-07")).toEqual({ tipo: "pesagem", data: "2027-01-13" });
      expect(proximoDiaDeMedir("2027-01-05", 3, "2027-01-06")).toEqual({ tipo: "completo", data: "2027-01-06" });
    });
    it("o ciclo completo de 06/01 vale na sexta 08/01 se o dia trocado começou em 06/01", () => {
      expect(cicloVigente("2027-01-08", 3, "2027-01-06")).toEqual({ tipo: "completo", data: "2027-01-06" });
    });
    it("último completo respeita a data", () => {
      expect(ultimoDiaCompleto("2027-01-13", 3, "2027-01-07")).toBeNull();
      expect(ultimoDiaCompleto("2027-01-13", 3, "2027-01-01")).toBe("2027-01-06");
    });
  });
});
