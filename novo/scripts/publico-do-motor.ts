// A pasta pública do motor. O `publicDir` do Vite é um só e é do perfil (ícones dela); os arquivos
// públicos do motor (o sw-lembretes.js da E6; o 404.html e o novo/sw.js da E7) moram em
// novo/publico-motor/ e chegam ao dist por este plugin, com o mesmo caminho e os mesmos bytes.
// No dev, o mesmo plugin serve a pasta sob a base. Arquivo oculto (.gitkeep) não vai.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";

/** Caminhos relativos (com "/") de todo arquivo da pasta, subpastas inclusas, sem os ocultos. */
export function arquivosPublicos(pasta: string): string[] {
  if (!existsSync(pasta)) return [];
  const listar = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true })
      .filter((e) => !e.name.startsWith("."))
      .flatMap((e) => (e.isDirectory() ? listar(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  return listar(pasta).map((f) => path.relative(pasta, f).replaceAll("\\", "/")).sort();
}

const TIPOS: Record<string, string> = {
  ".js": "text/javascript; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".txt": "text/plain; charset=utf-8",
};

export function publicoDoMotor({ pasta, publicDirDoPerfil }: { pasta: string; publicDirDoPerfil: string }): Plugin {
  return {
    name: "publico-do-motor",
    configureServer(servidor) {
      const base = servidor.config.base;
      servidor.middlewares.use((req, res, next) => {
        const url = decodeURIComponent((req.url ?? "").split("?")[0]);
        if (!url.startsWith(base)) return next();
        const rel = url.slice(base.length);
        if (!arquivosPublicos(pasta).includes(rel)) return next();
        res.setHeader("Content-Type", TIPOS[path.extname(rel)] ?? "application/octet-stream");
        res.end(readFileSync(path.join(pasta, rel)));
      });
    },
    generateBundle(_opcoes, bundle) {
      const doPerfil = new Set(arquivosPublicos(publicDirDoPerfil));
      for (const rel of arquivosPublicos(pasta)) {
        if (doPerfil.has(rel) || rel in bundle) this.error(`publico-motor: "${rel}" já existe no dist (perfil ou bundle)`);
        this.emitFile({ type: "asset", fileName: rel, source: readFileSync(path.join(pasta, rel)) });
      }
    },
  };
}
