import { mkdirSync, writeFileSync } from "node:fs";
import { join, relative, resolve, isAbsolute } from "node:path";
import { CATALOGO } from "@/catalogo";
import { paraMarkdown } from "@/catalogo/revisao";
import { PERFIL } from "@perfil";
import { FATIAS, type AreaConteudo } from "@/perfil/conteudo/index";
import { custoEmMarkdown } from "./conteudo/comida-custo";

// Gera a revisão de uma área em markdown pra ela ler (E6, Task 2). Só roda com REVISAO_AREA:
//   REVISAO_AREA=treino npm run test:novo -- perfil/revisao
// A saída é REVISAO_SAIDA ou, sem ela, a pasta "revisao" ao lado do repositório (Desktop\revisao). Nunca dentro do
// repositório: o conteúdo dela não entra no git por aqui.

const RAIZ = resolve(__dirname, "../../..");
const AREA = process.env.REVISAO_AREA;
const SAIDA = resolve(process.env.REVISAO_SAIDA ?? join(RAIZ, "..", "revisao"));

const dentroDoRepo = (pasta: string) => {
  const r = relative(RAIZ, pasta);
  return r === "" || (!r.startsWith("..") && !isAbsolute(r));
};

describe("revisão em markdown", () => {
  it.runIf(AREA)(`escreve ${AREA}.md fora do repositório`, () => {
    const area = AREA as string;
    expect(Object.keys(FATIAS), `área desconhecida: "${area}"`).toContain(area);
    expect(dentroDoRepo(SAIDA), `a saída ${SAIDA} fica dentro do repositório`).toBe(false);
    const titulo = PERFIL.textos.praVoces;
    const base = paraMarkdown(CATALOGO, area, FATIAS[area as AreaConteudo], titulo ? { tituloPraVoces: titulo } : undefined);
    // Comida (E6, Task 6): o custo da semana e do mês sai da Compras e vai pra revisão, nunca contra número no teste.
    const md = area === "comida" ? `${base}\n${custoEmMarkdown()}` : base;
    mkdirSync(SAIDA, { recursive: true });
    writeFileSync(join(SAIDA, `${area}.md`), md, "utf8");
  });

  it("a pasta de saída padrão fica fora do repositório", () => {
    expect(dentroDoRepo(resolve(join(RAIZ, "..", "revisao")))).toBe(false);
    expect(dentroDoRepo(join(RAIZ, "novo"))).toBe(true);
  });
});
