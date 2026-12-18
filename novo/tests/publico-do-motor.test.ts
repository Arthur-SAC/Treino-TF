import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { arquivosPublicos, publicoDoMotor } from "../scripts/publico-do-motor";

// A pasta pública do motor: arquivos do motor (sw-lembretes.js da E6; 404.html e novo/sw.js da E7) chegam
// ao dist por este plugin, sem depender do publicDir, que é do perfil.

const raiz = path.resolve(__dirname, "../..");
let tmp: string[] = [];
function pasta(arquivos: Record<string, string>): string {
  const dir = mkdtempSync(path.join(tmpdir(), "publico-motor-"));
  tmp.push(dir);
  for (const [rel, conteudo] of Object.entries(arquivos)) {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), conteudo);
  }
  return dir;
}
afterEach(() => {
  for (const d of tmp) rmSync(d, { recursive: true, force: true });
  tmp = [];
});

type Emitido = { type: string; fileName: string; source: Uint8Array };
function gerar(plugin: ReturnType<typeof publicoDoMotor>, bundle: Record<string, unknown> = {}) {
  const emitidos: Emitido[] = [];
  const contexto = {
    emitFile: (e: Emitido) => void emitidos.push(e),
    error: (msg: string) => {
      throw new Error(msg);
    },
  };
  const gancho = plugin.generateBundle as unknown as (this: typeof contexto, o: unknown, b: Record<string, unknown>) => void;
  gancho.call(contexto, {}, bundle);
  return emitidos;
}

describe("pasta pública do motor", () => {
  it("todo arquivo da pasta (subpastas inclusas, sem os ocultos) vai pro dist com o mesmo caminho e os mesmos bytes", () => {
    const motor = pasta({ "sw-extra.js": "self.x = 1;", "novo/index.html": "<p>oi</p>", ".gitkeep": "" });
    const perfil = pasta({ "icons/a.svg": "<svg/>" });
    const emitidos = gerar(publicoDoMotor({ pasta: motor, publicDirDoPerfil: perfil }));
    expect(emitidos.map((e) => e.fileName).sort()).toEqual(["novo/index.html", "sw-extra.js"]);
    for (const e of emitidos) {
      expect(e.type).toBe("asset");
      expect(Buffer.from(e.source).equals(readFileSync(path.join(motor, e.fileName)))).toBe(true);
    }
  });

  it("pasta vazia ou ausente não emite nada", () => {
    expect(gerar(publicoDoMotor({ pasta: pasta({ ".gitkeep": "" }), publicDirDoPerfil: pasta({}) }))).toEqual([]);
    expect(arquivosPublicos(path.join(tmpdir(), "nao-existe-publico-motor"))).toEqual([]);
  });

  it("mesmo caminho na pasta do perfil ou no bundle para o build", () => {
    const motor = pasta({ "icons/a.svg": "<svg/>" });
    expect(() => gerar(publicoDoMotor({ pasta: motor, publicDirDoPerfil: pasta({ "icons/a.svg": "x" }) }))).toThrow(/icons\/a\.svg/);
    const solto = pasta({ "index.html": "x" });
    expect(() => gerar(publicoDoMotor({ pasta: solto, publicDirDoPerfil: pasta({}) }), { "index.html": {} })).toThrow(/index\.html/);
  });

  it("no dev, serve o arquivo da pasta sob a base e deixa o resto passar", () => {
    const motor = pasta({ "sw-extra.js": "self.x = 1;" });
    const plugin = publicoDoMotor({ pasta: motor, publicDirDoPerfil: pasta({}) });
    let usar: ((req: { url?: string }, res: unknown, next: () => void) => void) | undefined;
    const servidor = { config: { base: "/app/" }, middlewares: { use: (f: typeof usar) => void (usar = f) } };
    (plugin.configureServer as unknown as (s: typeof servidor) => void)(servidor);
    const res = { setHeader: vi.fn(), end: vi.fn() };
    const next = vi.fn();
    usar!({ url: "/app/sw-extra.js?v=1" }, res, next);
    expect(next).not.toHaveBeenCalled();
    expect(res.setHeader).toHaveBeenCalledWith("Content-Type", "text/javascript; charset=utf-8");
    expect(Buffer.from(res.end.mock.calls[0][0]).toString()).toBe("self.x = 1;");
    usar!({ url: "/app/outro.js" }, res, next);
    usar!({ url: "/app/../../segredo" }, res, next);
    expect(next).toHaveBeenCalledTimes(2);
  });

  it("o vite.config do novo usa a pasta novo/publico-motor e o publicDir do perfil", () => {
    const config = readFileSync(path.join(raiz, "novo/vite.config.ts"), "utf8");
    expect(config).toMatch(/publicoDoMotor\(\{\s*pasta:\s*path\.resolve\(aqui, "publico-motor"\),\s*publicDirDoPerfil:\s*PUBLICO_DO_PERFIL\s*\}\)/);
    expect(config).toMatch(/publicDir:\s*PUBLICO_DO_PERFIL/);
    expect(config).toContain('const PUBLICO_DO_PERFIL = path.resolve(aqui, "src/perfil/publico");');
  });
});
