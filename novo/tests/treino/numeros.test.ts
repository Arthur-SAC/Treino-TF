import { describe, expect, it } from "vitest";
import { formatarKg, formatarUltima, lerKg, lerReps } from "../../src/treino/numeros";

describe("lerKg", () => {
  it.each([["42,5", 42.5], ["42.5", 42.5], [" 40 ", 40], ["0", 0], ["500", 500]])("lerKg(%s) = %s", (t, v) => expect(lerKg(t)).toBe(v));
  it.each(["4..5", "-3", "abc", "501", "4,555", "4,5,5"])("lerKg(%s) é inválido", (t) => expect(lerKg(t)).toBe("invalido"));
  it("vazio", () => { expect(lerKg("")).toBe("vazio"); expect(lerKg("   ")).toBe("vazio"); });
});

describe("lerReps", () => {
  it.each([["10", 10], [" 1 ", 1], ["100", 100]])("lerReps(%s) = %s", (t, v) => expect(lerReps(t)).toBe(v));
  it.each(["0", "8,5", "101", "x", "-2"])("lerReps(%s) é inválido", (t) => expect(lerReps(t)).toBe("invalido"));
  it("vazio", () => expect(lerReps("")).toBe("vazio"));
});

describe("formatação", () => {
  it("formatarKg", () => { expect(formatarKg(42.5)).toBe("42,5"); expect(formatarKg(40)).toBe("40"); expect(formatarKg(0)).toBe("0"); });
  it("formatarUltima", () => {
    expect(formatarUltima({ kg: 40, reps: 10 })).toBe("40 × 10");
    expect(formatarUltima({ kg: 42.5, reps: 8 })).toBe("42,5 × 8");
    expect(formatarUltima({ kg: 0, reps: 12 })).toBe("12 reps");
    expect(formatarUltima(null)).toBe("—");
  });
});
