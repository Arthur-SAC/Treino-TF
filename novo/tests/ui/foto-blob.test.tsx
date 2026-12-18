import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FotoBlob } from "@/ui/FotoBlob";

beforeEach(() => {
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
// Desmonta antes de restaurar: a imagem ainda montada não pode chamar o revokeObjectURL de verdade.
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("FotoBlob: carregar sem travar a rolagem", () => {
  it("repassa loading e decoding quando vêm", async () => {
    render(<FotoBlob blob={new Blob(["a"])} chave={1} alt="a" loading="lazy" decoding="async" />);
    const img = await screen.findByRole("img", { name: "a" });
    expect(img).toHaveAttribute("src", "blob:x");
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("decoding", "async");
  });

  it("sem as props, a imagem sai como antes (sem loading nem decoding)", async () => {
    render(<FotoBlob blob={new Blob(["a"])} chave={1} alt="a" />);
    const img = await screen.findByRole("img", { name: "a" });
    expect(img).not.toHaveAttribute("loading");
    expect(img).not.toHaveAttribute("decoding");
  });
});
