import { PERFIL } from "@perfil";
import { db } from "../../src/dados/banco";
import { lerAcademia, NOME_ACADEMIA } from "../../src/dados/academia";
import { gravarEstado } from "../../src/dados/estado";

// Sem id do perfil: vale pra qualquer perfil com ao menos duas academias.
beforeEach(async () => {
  await db.estado.clear();
});

describe("academia atual", () => {
  it("sem registro, é a padrão do perfil", async () => {
    expect(await lerAcademia()).toBe(PERFIL.academias.padrao);
  });

  it("com valor que não é academia do perfil, cai na padrão", async () => {
    await gravarEstado("academia", "nao-existe");
    expect(await lerAcademia()).toBe(PERFIL.academias.padrao);
  });

  it("com academia do perfil gravada, devolve essa", async () => {
    const outra = PERFIL.academias.ids.find((a) => a !== PERFIL.academias.padrao)!;
    await gravarEstado("academia", outra);
    expect(await lerAcademia()).toBe(outra);
  });

  it("os nomes visíveis são os do perfil", () => {
    expect(NOME_ACADEMIA).toBe(PERFIL.academias.nomes);
  });
});
