import { formatar, formatarDelta, formatarDeltaRazao, formatarNumero, lerNumero, LIMITE_SALTO, validarValor } from "@/medir/valor";

describe("lerNumero", () => {
  it.each([["72,5", 72.5], ["72.5", 72.5], [" 64 ", 64], ["71,86", 71.9]])("lerNumero(%s) = %s", (t, n) => expect(lerNumero(t)).toBe(n));
  it.each(["", "abc", "9,5,5", "-3", "0"])("lerNumero(%s) = null", (t) => expect(lerNumero(t)).toBeNull());
  it("não corta valor absurdo: quem decide é a validação", () => expect(lerNumero("520")).toBe(520));
});

describe("validarValor (perfil de exemplo: massa 32–240 kg, cintura 45–155 cm)", () => {
  it("valor absurdo pede confirmação por estar fora da faixa", () =>
    expect(validarValor("massa", 520, 77)).toEqual({ ok: false, motivo: "fora-da-faixa", mensagem: "520 kg está fora do esperado pra massa (32–240 kg). Confere?" }));
  it("cintura de 10 cm pede confirmação", () => expect(validarValor("volta-cintura", 10)).toMatchObject({ ok: false, motivo: "fora-da-faixa" }));
  it("770 em vez de 77 cai fora da faixa", () => expect(validarValor("massa", 770, 77).ok).toBe(false));
  it("a faixa é conferida antes do salto", () => expect(validarValor("massa", 520, 77)).toMatchObject({ motivo: "fora-da-faixa" }));
  it("salto acima de 3 kg pede confirmação com o anterior", () =>
    expect(validarValor("massa", 72.5, 77)).toEqual({ ok: false, motivo: "salto", mensagem: "Da última vez foi 77 kg. 72,5 kg é uma diferença de 4,5 kg. Confere?" }));
  it("salto de 6 cm pede confirmação", () => expect(validarValor("volta-quadril", 106, 100).ok).toBe(false));
  it("o limite é inclusivo: 3 kg e 5 cm passam", () => {
    expect(LIMITE_SALTO).toEqual({ kg: 3, cm: 5 });
    expect(validarValor("massa", 74, 77)).toEqual({ ok: true });
    expect(validarValor("volta-quadril", 105, 100)).toEqual({ ok: true });
  });
  it("os limites exatos da faixa (32 e 240 kg) são aceitos", () => {
    expect(validarValor("massa", 32)).toEqual({ ok: true });
    expect(validarValor("massa", 240)).toEqual({ ok: true });
    expect(validarValor("massa", 31.9).ok).toBe(false);
    expect(validarValor("massa", 240.1).ok).toBe(false);
  });
  it("variação normal passa", () => {
    expect(validarValor("massa", 76.3, 77)).toEqual({ ok: true });
    expect(validarValor("volta-quadril", 99, 100)).toEqual({ ok: true });
  });
  it("sem anterior só confere a faixa", () => expect(validarValor("massa", 120)).toEqual({ ok: true }));
  it("ruído de ponto flutuante não vira salto", () => expect(validarValor("massa", 74.1, 77.1)).toEqual({ ok: true }));
});

describe("formatação pt-BR", () => {
  it("valor com unidade", () => {
    expect(formatar(77, "kg")).toBe("77 kg");
    expect(formatar(76.5, "kg")).toBe("76,5 kg");
    expect(formatar(64, "cm")).toBe("64 cm");
  });
  it("número sem unidade", () => expect(formatarNumero(76.5)).toBe("76,5"));
  it("delta arredondado, com seta", () => {
    expect(formatarDelta(76.3 - 77, "kg")).toBe("▼ 0,7 kg");
    expect(formatarDelta(1, "cm")).toBe("▲ 1 cm");
    expect(formatarDelta(0, "cm")).toBe("= 0 cm");
    expect(formatarDelta(0.04, "cm")).toBe("= 0 cm");
  });
  it("delta da razão com 2 casas", () => {
    expect(formatarDeltaRazao(0.91 - 0.93)).toBe("▼ 0,02");
    expect(formatarDeltaRazao(0.015)).toBe("▲ 0,02");
    expect(formatarDeltaRazao(0)).toBe("= 0,00");
  });
});
