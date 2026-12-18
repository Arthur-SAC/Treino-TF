import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exportarArquivo } from "../../src/medir/arquivo";

const blob = new Blob(["x"], { type: "application/octet-stream" });

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:x");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
});
afterEach(() => vi.useRealTimers());

describe("exportarArquivo", () => {
  it("compartilha quando o navegador aceita arquivo", async () => {
    const compartilhar = vi.fn(async (_f: File) => {});
    expect(await exportarArquivo("a.backup", blob, "share", { podeCompartilhar: () => true, compartilhar })).toBe("compartilhado");
    expect(compartilhar).toHaveBeenCalledWith(expect.objectContaining({ name: "a.backup" }));
  });

  it("senão baixa com <a download>, e só revoga o link depois de 60 s", async () => {
    vi.useFakeTimers();
    const links: HTMLAnchorElement[] = [];
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      links.push(this);
    });
    expect(await exportarArquivo("a.backup", blob, "share", { podeCompartilhar: () => false, compartilhar: vi.fn() })).toBe("baixado");
    expect(clique).toHaveBeenCalledTimes(1);
    expect(links[0].download).toBe("a.backup");
    expect(links[0].getAttribute("href")).toBe("blob:x");
    vi.advanceTimersByTime(59_000);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1_000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:x");
  });

  it("fechar a folha de compartilhar é cancelar: não baixa", async () => {
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const compartilhar = vi.fn(async () => {
      throw new DOMException("fechou", "AbortError");
    });
    expect(await exportarArquivo("a.backup", blob, "share", { podeCompartilhar: () => true, compartilhar })).toBe("cancelado");
    expect(clique).not.toHaveBeenCalled();
  });

  it("outro erro do compartilhar cai no <a download>", async () => {
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const compartilhar = vi.fn(async () => {
      throw new DOMException("gesto expirou", "NotAllowedError");
    });
    expect(await exportarArquivo("a.backup", blob, "share", { podeCompartilhar: () => true, compartilhar })).toBe("baixado");
    expect(clique).toHaveBeenCalledTimes(1);
  });

  it("sem deps, usa navigator.canShare e navigator.share", async () => {
    const share = vi.fn(async () => {});
    const canShare = vi.fn(() => true);
    vi.stubGlobal("navigator", { ...navigator, canShare, share });
    try {
      expect(await exportarArquivo("a.backup", blob, "share")).toBe("compartilhado");
      const arg = (share.mock.calls[0] as unknown as [ShareData])[0];
      expect(arg.files?.[0].name).toBe("a.backup");
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("modo download baixa direto, mesmo com o compartilhar disponível", async () => {
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const compartilhar = vi.fn(async () => {});
    expect(await exportarArquivo("a.backup", blob, "download", { podeCompartilhar: () => true, compartilhar })).toBe("baixado");
    expect(compartilhar).not.toHaveBeenCalled();
    expect(clique).toHaveBeenCalledTimes(1);
  });

  it("sem navigator.canShare, baixa", async () => {
    const clique = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    vi.stubGlobal("navigator", { ...navigator, canShare: undefined, share: undefined });
    try {
      expect(await exportarArquivo("a.backup", blob, "share")).toBe("baixado");
      expect(clique).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
