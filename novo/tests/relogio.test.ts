import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const DONO = path.join(SRC, "rotina", "data.ts");

function arquivos(dir: string): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const p = path.join(dir, nome);
    if (statSync(p).isDirectory()) return arquivos(p);
    return /\.(ts|tsx)$/.test(nome) ? [p] : [];
  });
}

describe("relógio", () => {
  it("só rotina/data.ts lê o relógio", () => {
    const todos = arquivos(SRC);
    expect(todos.length).toBeGreaterThan(10);
    const ofensores = todos
      .filter((p) => p !== DONO)
      .filter((p) => /Date\.now\(\)|new Date\(\s*\)/.test(readFileSync(p, "utf8")))
      .map((p) => path.relative(SRC, p).replace(/\\/g, "/"));
    expect(ofensores).toEqual([]);
  });
});
