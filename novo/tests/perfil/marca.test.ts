import { readFileSync } from "node:fs";
import path from "node:path";
import resolveConfig from "tailwindcss/resolveConfig";
import config from "../../tailwind.config";
import { MARCA } from "@/perfil/marca";
import { ehRosa } from "./cores";

const raiz = path.resolve(__dirname, "../../..");
const ler = (arq: string) => readFileSync(path.join(raiz, arq), "utf8");
const ICONES = "novo/src/perfil/publico/icons";

describe("marca", () => {
  it("os tokens do Tailwind são os de antes", () => {
    const tema = resolveConfig(config).theme as unknown as Record<string, Record<string, unknown>>;
    expect(tema.colors.creme).toBe("#F6F0E8");
    expect(tema.colors.card).toBe("#FFFFFF");
    expect(tema.colors.acao).toBe("#B3122A");
    expect(tema.colors.concluido).toEqual({ DEFAULT: "#1F4D3A", fundo: "#E4EFE8" });
    expect(tema.colors.texto).toEqual({ DEFAULT: "#1F1612", secundario: "#7A655B" });
    expect(tema.colors.trilho).toBe("#E6DACD");
    expect(tema.colors.divisoria).toBe("#F2EBE3");
    expect(tema.colors.atributo).toEqual({
      tijolo: "#9C2B1E", floresta: "#1F4D3A", petroleo: "#0F4C5C", berinjela: "#3F1D4E",
      cobre: "#8B4A2B", oliva: "#556B2F", marinho: "#14213D",
    });
    expect(tema.minHeight.toque).toBe("44px");
    expect(tema.minWidth.toque).toBe("44px");
    expect(tema.fontFamily.titulo).toEqual(["Georgia", '"Times New Roman"', "serif"]);
  });

  it("nome, título e cores da festa", () => {
    expect(MARCA.nome).toBe("Treino prévia");
    expect(MARCA.titulo).toBe("Treino");
    expect(MARCA.festa.cores).toEqual(["#B3122A", "#1F4D3A", "#8B4A2B"]);
  });

  it("rosa nunca", () => {
    expect(ehRosa("#F4A6C0")).toBe(true);
    expect(ehRosa("#B3122A")).toBe(false);
    expect(ehRosa("#FFFFFF")).toBe(false);
    expect(ehRosa("#F6F0E8")).toBe(false);
    const cores = [...Object.values(MARCA.cores), ...Object.values(MARCA.coresAtributo), ...MARCA.festa.cores, MARCA.festa.onda];
    for (const c of cores) expect(ehRosa(c), c).toBe(false);
  });

  it("os arquivos de ícone existem e os PNG têm o tamanho certo", () => {
    const tamanhos: Record<string, number> = { "icone-192.png": 192, "icone-512.png": 512, "icone-maskable-512.png": 512 };
    for (const [arq, lado] of Object.entries(tamanhos)) {
      const buf = readFileSync(path.join(raiz, ICONES, arq));
      expect(buf.subarray(1, 4).toString("ascii"), arq).toBe("PNG");
      expect(buf.subarray(12, 16).toString("ascii"), arq).toBe("IHDR");
      expect(buf.readUInt32BE(16), arq).toBe(lado);
      expect(buf.readUInt32BE(20), arq).toBe(lado);
    }
  });

  it("logo.svg e favicon.svg só usam as cores da marca", () => {
    const permitidas = [MARCA.cores.acao, MARCA.cores.creme, MARCA.cores.concluido].map((c) => c.toLowerCase());
    permitidas.push("none", "currentcolor");
    for (const arq of ["logo.svg", "favicon.svg"]) {
      const svg = ler(`${ICONES}/${arq}`);
      const cores = [...svg.matchAll(/(?:fill|stroke|stop-color|color)\s*[=:]\s*"?([^";\s>]+)/g)].map((m) => m[1].toLowerCase());
      expect(cores.length, arq).toBeGreaterThan(0);
      for (const c of cores) expect(permitidas, `${arq}: ${c}`).toContain(c);
      expect(svg, arq).not.toMatch(/rgb\(|hsl\(|<image|<text/i);
    }
  });

  it("o manifesto e o index.html leem a marca na hora do build", () => {
    const vite = ler("novo/vite.config.ts");
    expect(vite).toContain("name: MARCA.nome");
    expect(vite).toContain("short_name: MARCA.nome");
    expect(vite).toContain("theme_color: MARCA.cores.creme");
    expect(vite).toContain("publicDir");
    const html = ler("novo/index.html");
    expect(html).toContain("%COR_FUNDO%");
    expect(html).toContain("%TITULO_APP%");
  });
});
