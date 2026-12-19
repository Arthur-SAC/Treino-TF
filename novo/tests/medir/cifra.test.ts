import { describe, expect, it } from "vitest";
import { base64ParaBytes, bytesParaBase64, cifrar, decifrar } from "../../src/medir/cifra";

describe("cifra", () => {
  it("ida e volta", async () => expect(await decifrar(await cifrar("oi", "segredo1"), "segredo1")).toBe("oi"));
  it("senha com acento abre igual, digitada em qualquer teclado (NFC × NFD)", async () => {
    const composta = "coração".normalize("NFC");
    const decomposta = "coração".normalize("NFD");
    expect(composta).not.toBe(decomposta);
    expect(await decifrar(await cifrar("oi", decomposta), composta)).toBe("oi");
  });
  it("senha errada lança", async () => await expect(decifrar(await cifrar("oi", "segredo1"), "outra123")).rejects.toThrow());
  it("acentos e texto longo voltam iguais", async () => {
    const texto = "Medições: ação, coração. ".repeat(5000);
    expect(await decifrar(await cifrar(texto, "s"), "s")).toBe(texto);
  });
  it("o mesmo texto cifrado duas vezes sai diferente (salt e iv novos)", async () =>
    expect(await cifrar("oi", "segredo1")).not.toBe(await cifrar("oi", "segredo1")));
  it("formato: base64 de salt(16) || iv(12) || cifra", async () => {
    const bytes = base64ParaBytes(await cifrar("oi", "segredo1"));
    // "oi" = 2 bytes; AES-GCM acrescenta a etiqueta de 16 bytes.
    expect(bytes.length).toBe(16 + 12 + 2 + 16);
  });
  it("senha vazia é recusada", async () => {
    await expect(cifrar("oi", "")).rejects.toThrow();
    await expect(decifrar(await cifrar("oi", "s"), "")).rejects.toThrow();
  });
  it("texto que não é base64 ou curto demais lança", async () => {
    await expect(decifrar("@@@", "s")).rejects.toThrow();
    await expect(decifrar(bytesParaBase64(new Uint8Array(20)), "s")).rejects.toThrow();
  });
  it("bytesParaBase64 aguenta 300 mil bytes (em pedaços, sem estourar a pilha) e volta igual", () => {
    const bytes = new Uint8Array(300_000).map((_, i) => (i * 31) % 256);
    const volta = base64ParaBytes(bytesParaBase64(bytes));
    expect(volta.length).toBe(bytes.length);
    expect(volta.every((b, i) => b === bytes[i])).toBe(true);
    expect(bytesParaBase64(new Uint8Array([104, 105]))).toBe(btoa("hi"));
  });
});
