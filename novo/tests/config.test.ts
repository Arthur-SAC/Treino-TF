import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const raiz = path.resolve(__dirname, "../..");
const ler = (arq: string) => readFileSync(path.join(raiz, arq), "utf8");

describe("configuração do app novo", () => {
  it("o service worker antigo não engole as rotas do novo", () => {
    const antigo = ler("vite.config.ts");
    expect(antigo).toMatch(/navigateFallbackDenylist:\s*\[\s*\/\^\\\/Treino-TF\\\/novo\\\//);
  });
  it("o novo tem base, escopo e fallback próprios", () => {
    const novo = ler("novo/vite.config.ts");
    expect(novo).toContain('base: "/Treino-TF/novo/"');
    expect(novo).toContain('scope: "/Treino-TF/novo/"');
    expect(novo).toContain('navigateFallback: "/Treino-TF/novo/index.html"');
    expect(novo).toContain('outDir: "../dist/novo"');
  });
  it("o deploy constrói o novo antes de empacotar", () => {
    const wf = ler(".github/workflows/deploy.yml");
    expect(wf.indexOf("npm run build:novo")).toBeGreaterThan(wf.search(/run: npm run build\r?\n/));
    expect(wf.indexOf("npm run build:novo")).toBeLessThan(wf.indexOf("upload-pages-artifact"));
  });
  it("o deploy roda os testes do novo (catálogo incluso) depois do npm ci e antes de qualquer build", () => {
    const wf = ler(".github/workflows/deploy.yml");
    const testes = wf.search(/- run: npm run test:novo\r?\n/);
    expect(testes).toBeGreaterThan(wf.indexOf("npm ci"));
    for (const build of [/run: npm run build\r?\n/, /run: npm run build:novo/, /run: npm run build:app/]) {
      expect(testes).toBeLessThan(wf.search(build));
    }
  });

  it("o 404.html da raiz manda /Treino-TF/novo/* pra raiz do novo antes do redirecionamento genérico do antigo", () => {
    const html = ler("public/404.html");
    const ramoNovo = html.search(/pathname\.indexOf\('\/Treino-TF\/novo\/'\)\s*===\s*0/);
    expect(ramoNovo).toBeGreaterThan(-1);
    expect(html).toMatch(/l\.replace\(l\.protocol \+ '\/\/' \+ l\.host \+ '\/Treino-TF\/novo\/'\)/);
    const generico = html.indexOf("'/?/'");
    expect(generico).toBeGreaterThan(ramoNovo);
  });

  it("manifesto aponta pros 3 PNGs (192, 512, maskable com purpose 'maskable') e o index.html pro favicon.svg", () => {
    const novo = ler("novo/vite.config.ts");
    expect(novo).toMatch(/src:\s*"icons\/icone-192\.png",\s*sizes:\s*"192x192",\s*type:\s*"image\/png"/);
    expect(novo).toMatch(/src:\s*"icons\/icone-512\.png",\s*sizes:\s*"512x512",\s*type:\s*"image\/png"/);
    expect(novo).toMatch(
      /src:\s*"icons\/icone-maskable-512\.png",\s*sizes:\s*"512x512",\s*type:\s*"image\/png",\s*purpose:\s*"maskable"/,
    );
    expect(novo).not.toMatch(/icon-192\.svg|icon-512\.svg|maskable-icon\.svg/);
    const html = ler("novo/index.html");
    expect(html).toMatch(/<link rel="icon" type="image\/svg\+xml" href="\/Treino-TF\/novo\/icons\/favicon\.svg"/);
  });
});
