import { beforeEach, describe, expect, it, vi } from "vitest";
import { PERFIL } from "@perfil";
import { db } from "../../src/dados/banco";
import { marcarComprado, marcarPulado } from "../../src/dados/compras";
import { gravarEstado } from "../../src/dados/estado";
import { CHAVE_RECALCULAR_NIVEIS, chaveAgoraNao, chaveNivelAceito, lerEstadoNiveis, recalcularNiveisAceitos } from "../../src/dados/niveis";
import { adicionarImagem } from "../../src/dados/mural";
import { gravarMedicao, semearPartida } from "../../src/dados/medicoes";
import {
  ErroBackup, ROTULO_TABELA, desserializarValor, gerarArquivoDeBackup, lerArquivoDeBackup, montarBackup, restaurarBackup,
  resumirSubstituicao, rotuloDaTabela, serializarValor, type ConteudoBackup,
} from "../../src/medir/backup";
import { INTERVALO_BACKUP_DIAS, backupVencido, diasSemBackup } from "../../src/medir/backup-lembrete";
import { cifrar } from "../../src/medir/cifra";

const IDS = PERFIL.medidas.ids;
const N = IDS.length; // 4 no perfil de exemplo
const DEPOIS = "2027-01-06";
// Valores do exemplo, perto da partida dele (77 / 93 / 100 / 110), nunca os dela.
const VALORES_DEPOIS = [76.6, 92, 101, 109];

async function zerar() {
  db.close();
  await db.delete();
  await db.open();
}

beforeEach(async () => {
  vi.restoreAllMocks();
  await zerar();
});

const fotoSerializada = (id: number, data: string, vista: string) => ({ id, data, vista, blob: { __blob: btoa("abc"), tipo: "image/jpeg" } });

/**
 * Backup com 2N medições (partida + DEPOIS), som desligado e uma foto, sem a tabela `sessoes`.
 * Aqui, depois: N + 1 medições e 2 sessões.
 */
async function cenario(): Promise<ConteudoBackup> {
  await semearPartida();
  for (const [i, id] of IDS.entries()) await gravarMedicao(id, VALORES_DEPOIS[i], DEPOIS);
  await gravarEstado("som:ligado", false);
  const c = await montarBackup(DEPOIS);
  const { sessoes: _fora, ...tabelas } = c.tabelas;
  void _fora;
  tabelas.fotos = [fotoSerializada(1, DEPOIS, "frente")];
  await zerar();
  await semearPartida();
  await gravarMedicao(IDS[0], 76.8, "2026-12-23");
  await db.sessoes.bulkAdd([
    { treino: "t-a", data: "2026-12-17", academia: PERFIL.academias.padrao, inicioEm: 1, fimEm: 2 },
    { treino: "t-b", data: "2026-12-18", academia: PERFIL.academias.padrao, inicioEm: 3, fimEm: 4 },
  ]);
  return { ...c, tabelas };
}

describe("montar", () => {
  it("o backup cobre todas as tabelas do banco (as das próximas entregas entram sozinhas)", async () =>
    expect(Object.keys((await montarBackup("2026-12-16")).tabelas).sort()).toEqual(db.tables.map((t) => t.name).sort()));
  it("leva formato, data e versão do banco", async () => {
    const c = await montarBackup("2026-12-16");
    expect(c).toMatchObject({ formato: 1, criadoEm: "2026-12-16", versaoBanco: db.verno });
  });
  it("toda tabela do banco tem rótulo; sem rótulo, 'Outros dados'", () => {
    for (const t of db.tables) expect(ROTULO_TABELA[t.name], t.name).toBeTruthy();
    expect(rotuloDaTabela("medicoes")).toBe("Medições");
    expect(rotuloDaTabela("futura")).toBe("Outros dados (futura)");
  });
});

describe("Blob", () => {
  it("Blob vira base64 e volta (serialização pura, Blob do Node)", async () => {
    const ida = (await serializarValor({ id: 1, blob: new Blob(["abc"], { type: "image/jpeg" }) })) as { blob: unknown };
    expect(ida.blob).toEqual({ __blob: btoa("abc"), tipo: "image/jpeg" });
    const volta = (desserializarValor(JSON.parse(JSON.stringify(ida))) as { blob: Blob }).blob;
    expect(volta).toBeInstanceOf(Blob);
    expect(await volta.text()).toBe("abc");
    expect(volta.type).toBe("image/jpeg");
  });
  it("Blob em qualquer campo, inclusive dentro de lista", async () => {
    const ida = await serializarValor({ chave: "x", valor: { lista: [new Blob(["z"], { type: "text/plain" }), 2] } });
    const volta = desserializarValor(JSON.parse(JSON.stringify(ida))) as { valor: { lista: [Blob, number] } };
    expect(await volta.valor.lista[0].text()).toBe("z");
    expect(volta.valor.lista[1]).toBe(2);
  });
  it.each([
    ["Date", new Date(0)],
    ["Map", new Map()],
    ["ArrayBuffer", new ArrayBuffer(2)],
    ["Uint8Array", new Uint8Array(2)],
    ["número não finito", Number.NaN],
  ])("valor que não é JSON nem Blob (%s) lança, em vez de virar outra coisa no arquivo", async (_nome, v) =>
    await expect(serializarValor({ chave: "x", valor: [v] })).rejects.toThrow());
  it("foto de 300 mil bytes vai e volta igual", async () => {
    const bytes = new Uint8Array(300_000).map((_, i) => (i * 7 + 3) % 256);
    const ida = await serializarValor([{ blob: new Blob([bytes], { type: "image/jpeg" }) }]);
    const [{ blob }] = desserializarValor(JSON.parse(JSON.stringify(ida))) as [{ blob: Blob }];
    const volta = new Uint8Array(await blob.arrayBuffer());
    expect(volta.length).toBe(300_000);
    expect(volta.every((b, i) => b === bytes[i])).toBe(true);
    expect(blob.type).toBe("image/jpeg");
  });
});

describe("arquivo", () => {
  it("arquivo ida e volta com senha", async () => {
    await semearPartida();
    const { nome, blob } = await gerarArquivoDeBackup("2026-12-16", "segredo1");
    // .txt e text/plain: o Chrome do Android só abre a folha de compartilhar com tipo que ele conhece.
    expect(nome).toBe("treino-2026-12-16.txt");
    expect(blob.type).toBe("text/plain");
    expect((await lerArquivoDeBackup(await blob.text(), "segredo1")).tabelas.medicoes).toHaveLength(N);
  });
  it("o envelope não revela o conteúdo", async () => {
    await semearPartida();
    const texto = await (await gerarArquivoDeBackup("2026-12-16", "segredo1")).blob.text();
    const env = JSON.parse(texto);
    expect(Object.keys(env).sort()).toEqual(["app", "criadoEm", "dados", "formato"]);
    expect(env).toMatchObject({ app: "treino-novo", formato: 1, criadoEm: "2026-12-16" });
    for (const t of db.tables) expect(texto).not.toContain(t.name);
    expect(texto).not.toContain(IDS[0]);
  });
  it("arquivo que não é backup", async () => await expect(lerArquivoDeBackup("{\"x\":1}", "s")).rejects.toMatchObject({ tipo: "formato" }));
  it("texto qualquer", async () =>
    await expect(lerArquivoDeBackup("lixo", "s")).rejects.toMatchObject({ tipo: "formato", message: "Esse arquivo não é um backup deste app." }));
  it("JSON que não é objeto", async () => await expect(lerArquivoDeBackup("null", "s")).rejects.toMatchObject({ tipo: "formato" }));
  it("senha errada", async () => {
    const texto = await (await gerarArquivoDeBackup("2026-12-16", "segredo1")).blob.text();
    await expect(lerArquivoDeBackup(texto, "errada12")).rejects.toMatchObject({ tipo: "senha", message: "Senha errada ou arquivo danificado." });
  });
  it("arquivo danificado no meio da cifra conta como senha errada ou dano", async () => {
    const env = JSON.parse(await (await gerarArquivoDeBackup("2026-12-16", "segredo1")).blob.text());
    const d: string = env.dados;
    const meio = Math.floor(d.length / 2);
    env.dados = d.slice(0, meio) + (d[meio] === "A" ? "B" : "A") + d.slice(meio + 1);
    await expect(lerArquivoDeBackup(JSON.stringify(env), "segredo1")).rejects.toMatchObject({ tipo: "senha" });
  });
  it("cifra certa com conteúdo que não é backup", async () => {
    const env = { app: "treino-novo", formato: 1, criadoEm: "2026-12-16", dados: await cifrar(JSON.stringify({ x: 1 }), "s") };
    await expect(lerArquivoDeBackup(JSON.stringify(env), "s")).rejects.toMatchObject({ tipo: "formato" });
    const semLista = { formato: 1, criadoEm: "2026-12-16", versaoBanco: 1, tabelas: { medicoes: {} } };
    const env2 = { ...env, dados: await cifrar(JSON.stringify(semLista), "s") };
    await expect(lerArquivoDeBackup(JSON.stringify(env2), "s")).rejects.toMatchObject({ tipo: "formato" });
  });
  it("backup de versão mais nova do app", async () => {
    const c = { formato: 1, criadoEm: "2026-12-16", versaoBanco: db.verno + 1, tabelas: {} };
    const env = { app: "treino-novo", formato: 1, criadoEm: "2026-12-16", dados: await cifrar(JSON.stringify(c), "s") };
    await expect(lerArquivoDeBackup(JSON.stringify(env), "s")).rejects.toMatchObject({
      tipo: "versao",
      message: "Esse backup é de uma versão mais nova do app. Atualize o app e tente de novo.",
    });
  });
  it("a leitura não olha a extensão: vale o envelope", async () => {
    await semearPartida();
    const texto = await (await gerarArquivoDeBackup("2026-12-16", "segredo1")).blob.text();
    // A tela lê o conteúdo do arquivo escolhido, qualquer que seja o nome; aqui só o texto importa.
    expect((await lerArquivoDeBackup(texto, "segredo1")).criadoEm).toBe("2026-12-16");
  });
  it("medição com valor NaN no banco: o backup sai com o resto e conta a deixada", async () => {
    await semearPartida();
    await db.medicoes.add({ medida: IDS[0], valor: Number.NaN, data: DEPOIS });
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([{ tabela: "medicoes", rotulo: "Medições", n: 1 }]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    expect(c.tabelas.medicoes).toHaveLength(N);
    await zerar();
    await restaurarBackup(c);
    expect(await db.medicoes.count()).toBe(N);
  });
  it("valor que o backup não sabe guardar (Date no estado) e linha que a restauração recusaria ficam de fora", async () => {
    await gravarEstado("quando", new Date(0));
    await gravarEstado("som:ligado", false);
    await db.marcacoes.put({ id: "x@2026-12-16", data: "2026-12-16" } as never);
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([
      { tabela: "marcacoes", rotulo: "Itens marcados", n: 1 },
      { tabela: "estado", rotulo: "Ajustes", n: 1 },
    ]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    expect(c.tabelas.estado).toEqual([{ chave: "som:ligado", valor: false }]);
    expect(c.tabelas.marcacoes).toEqual([]);
  });
  it("foto que não dá pra ler (arrayBuffer rejeita) fica de fora e o resto sai", async () => {
    await semearPartida();
    const ilegivel = new Blob(["x"], { type: "image/jpeg" });
    ilegivel.arrayBuffer = () => Promise.reject(new DOMException("sumiu", "NotReadableError"));
    const boa = new Blob([new Uint8Array([1, 2, 3])], { type: "image/jpeg" });
    vi.spyOn(db.table("fotos"), "toArray").mockResolvedValue([
      { id: 1, data: DEPOIS, vista: "frente", blob: ilegivel },
      { id: 2, data: DEPOIS, vista: "lado", blob: boa },
    ]);
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([{ tabela: "fotos", rotulo: "Fotos", n: 1 }]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    expect((c.tabelas.fotos as { id: number }[]).map((f) => f.id)).toEqual([2]);
    expect(c.tabelas.medicoes).toHaveLength(N);
  });
  it("ida e volta com uma foto de verdade: mesmos bytes e mesmo tipo", async () => {
    const bytes = new Uint8Array(300_000).map((_, i) => (i * 13 + 5) % 256);
    vi.spyOn(db.table("fotos"), "toArray").mockResolvedValue([
      { id: 4, data: DEPOIS, vista: "tras", blob: new Blob([bytes], { type: "image/jpeg" }) },
    ]);
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    const [foto] = desserializarValor(c.tabelas.fotos) as [{ id: number; vista: string; blob: Blob }];
    expect([foto.id, foto.vista]).toEqual([4, "tras"]);
    expect(foto.blob.type).toBe("image/jpeg");
    const volta = new Uint8Array(await foto.blob.arrayBuffer());
    expect(volta.length).toBe(bytes.length);
    expect(volta.every((b, i) => b === bytes[i])).toBe(true);
  });
  it("só dá erro de dados quando não dá pra gerar nada (a cifra falha)", async () => {
    await semearPartida();
    vi.spyOn(crypto.subtle, "encrypt").mockRejectedValueOnce(new RangeError("grande demais"));
    await expect(gerarArquivoDeBackup(DEPOIS, "segredo1")).rejects.toMatchObject({
      tipo: "dados",
      message: "Há dados que o app não consegue salvar no backup. Nada foi gerado.",
    });
  });
  it("ErroBackup é Error com o tipo", () => {
    const e = new ErroBackup("senha");
    expect(e).toBeInstanceOf(Error);
    expect(e.tipo).toBe("senha");
  });
});

describe("resumo", () => {
  it("resumo mostra o que vai substituir", async () => {
    const c = await cenario();
    const r = await resumirSubstituicao(c);
    expect(r.linhas).toContainEqual({ tabela: "medicoes", rotulo: "Medições", noBackup: 2 * N, aqui: N + 1, descartadas: 0 });
    expect(r.linhas).toContainEqual({ tabela: "fotos", rotulo: "Fotos", noBackup: 1, aqui: 0, descartadas: 0 });
    expect(r.linhas.map((l) => l.tabela)).not.toContain("sessoes");
    expect(r.criadoEm).toBe(DEPOIS);
  });
  // Revisão da E6: backup feito antes de a academia ser renomeada no perfil entra com o id novo (o exemplo renomeia
  // "velha" → "norte" e "antiga" → "sul").
  it("backup com o id antigo da academia entra traduzido: academia atual, variantes e sessões", async () => {
    const c = await cenario();
    const tabelas = {
      ...c.tabelas,
      estado: [...(c.tabelas.estado ?? []), { chave: "academia", valor: "antiga" }, { chave: "variante:velha:remada", valor: "remada-b" }],
      sessoes: [{ id: 1, treino: "t-a", data: "2026-12-14", academia: "velha", inicioEm: 1, fimEm: 2 }],
    };
    await restaurarBackup({ ...c, tabelas });
    expect(await db.estado.get("academia")).toEqual({ chave: "academia", valor: "sul" });
    expect(await db.estado.get("variante:norte:remada")).toEqual({ chave: "variante:norte:remada", valor: "remada-b" });
    expect(await db.estado.get("variante:velha:remada")).toBeUndefined();
    expect((await db.sessoes.toArray()).map((x) => x.academia)).toEqual(["norte"]);
  });
  it("tabela desconhecida vai pra ignoradas", async () => {
    const c = await cenario();
    expect((await resumirSubstituicao({ ...c, tabelas: { ...c.tabelas, futura: [] } })).ignoradas).toEqual(["futura"]);
  });
  it("conta o que vai entrar: sem duplicatas e sem linhas ilegíveis", async () => {
    const c = await cenario();
    const medicoes = [
      { id: 50, medida: IDS[0], valor: 76.2, data: "2027-01-13" },
      { id: 7, medida: IDS[0], valor: 76.4, data: "2027-01-13" },
      { id: 60, medida: IDS[1], valor: "91", data: "2027-01-13" },
    ];
    const r = await resumirSubstituicao({ ...c, tabelas: { ...c.tabelas, medicoes } });
    expect(r.linhas).toContainEqual({ tabela: "medicoes", rotulo: "Medições", noBackup: 1, aqui: N + 1, descartadas: 1 });
  });
  it("data que não existe no calendário (31 de fevereiro) é linha ilegível, não entra", async () => {
    const c = await cenario();
    const medicoes = [
      { id: 50, medida: IDS[0], valor: 76.2, data: "2027-01-13" },
      { id: 51, medida: IDS[1], valor: 91, data: "2027-02-31" },
    ];
    const r = await resumirSubstituicao({ ...c, tabelas: { ...c.tabelas, medicoes } });
    expect(r.linhas).toContainEqual({ tabela: "medicoes", rotulo: "Medições", noBackup: 1, aqui: N + 1, descartadas: 1 });
  });
  it("tabela do arquivo só com linhas ilegíveis não é restaurada e aparece em naoRestauradas", async () => {
    const c = await cenario();
    const ruim = { ...c, tabelas: { ...c.tabelas, fotos: [fotoSerializada(2, DEPOIS, "atras"), { id: 3, data: DEPOIS, vista: "lado" }] } };
    const r = await resumirSubstituicao(ruim);
    expect(r.naoRestauradas).toEqual([{ tabela: "fotos", rotulo: "Fotos", descartadas: 2 }]);
    expect(r.linhas.map((l) => l.tabela)).not.toContain("fotos");
    expect((await resumirSubstituicao(c)).naoRestauradas).toEqual([]);
  });
  it("o que não é backup dá erro antes do resumo", async () => {
    const c = await cenario();
    await expect(resumirSubstituicao({ ...c, versaoBanco: db.verno + 1 })).rejects.toMatchObject({ tipo: "versao" });
    await expect(resumirSubstituicao({ ...c, tabelas: { medicoes: {} } } as unknown as ConteudoBackup)).rejects.toMatchObject({ tipo: "formato" });
  });
});

describe("restaurar", () => {
  it("restaurar substitui as tabelas do backup e preserva as ausentes", async () => {
    const c = await cenario();
    await restaurarBackup(c);
    expect(await db.medicoes.count()).toBe(2 * N);
    expect(await db.sessoes.count()).toBe(2);
    expect((await db.estado.get("som:ligado"))?.valor).toBe(false);
    expect((await db.fotos.toArray()).map((f) => [f.id, f.data, f.vista])).toEqual([[1, DEPOIS, "frente"]]);
  });
  it("depois de restaurar, pede pro navegador não apagar os dados", async () => {
    const c = await cenario();
    const persist = vi.fn(async () => true);
    Object.defineProperty(navigator, "storage", { value: { persist }, configurable: true });
    try {
      await restaurarBackup(c);
      await vi.waitFor(() => expect(persist).toHaveBeenCalled());
    } finally {
      Object.defineProperty(navigator, "storage", { value: undefined, configurable: true });
    }
  });
  it("o restaurado conta como backup feito na data do arquivo", async () => {
    const c = await cenario();
    await gravarEstado("ultimoBackupEm", "2026-12-01");
    await restaurarBackup(c);
    expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe(DEPOIS);
  });
  it("falha no meio não apaga nada", async () => {
    const c = await cenario();
    const espiao = vi.spyOn(db.table("fotos"), "bulkPut").mockRejectedValueOnce(new Error("x"));
    await expect(restaurarBackup(c)).rejects.toThrow();
    expect(espiao).toHaveBeenCalled();
    expect(await db.medicoes.count()).toBe(N + 1);
    expect(await db.sessoes.count()).toBe(2);
    expect(await db.estado.get("som:ligado")).toBeUndefined();
    expect(await db.estado.get("ultimoBackupEm")).toBeUndefined();
  });
  it("fotos daqui continuam quando todas as fotos do arquivo são ilegíveis", async () => {
    const c = await cenario();
    await db.fotos.add({ data: "2026-12-23", vista: "frente", blob: new Blob(["a"]) });
    const ruim = { ...c, tabelas: { ...c.tabelas, fotos: [fotoSerializada(2, DEPOIS, "atras")] } };
    await restaurarBackup(ruim);
    expect((await db.fotos.toArray()).map((f) => [f.data, f.vista])).toEqual([["2026-12-23", "frente"]]);
    expect(await db.medicoes.count()).toBe(2 * N);
  });
  it("tabela vazia de verdade no arquivo continua substituindo", async () => {
    const c = await cenario();
    await db.fotos.add({ data: "2026-12-23", vista: "frente", blob: new Blob(["a"]) });
    await restaurarBackup({ ...c, tabelas: { ...c.tabelas, fotos: [] } });
    expect(await db.fotos.count()).toBe(0);
  });
  it("tabela desconhecida não impede o restaurar", async () => {
    const c = await cenario();
    await restaurarBackup({ ...c, tabelas: { ...c.tabelas, futura: [{ a: 1 }] } });
    expect(await db.medicoes.count()).toBe(2 * N);
  });
  it.each([
    ["medição com valor que não é número", "medicoes", { id: 99, medida: IDS[0], valor: "76", data: DEPOIS }],
    ["medição com data fora de AAAA-MM-DD", "medicoes", { id: 99, medida: IDS[0], valor: 76, data: "06/01/2027" }],
    ["medição sem medida", "medicoes", { id: 99, valor: 76, data: DEPOIS }],
    ["linha que não é objeto", "medicoes", null],
    ["foto com vista desconhecida", "fotos", fotoSerializada(2, DEPOIS, "atras")],
    ["foto sem imagem", "fotos", { id: 2, data: DEPOIS, vista: "lado" }],
    ["foto com imagem que não é base64", "fotos", { id: 2, data: DEPOIS, vista: "lado", blob: { __blob: "@@@", tipo: "image/jpeg" } }],
    ["estado sem chave", "estado", { valor: 1 }],
    ["marcação sem item", "marcacoes", { id: "x@2026-12-16", data: "2026-12-16" }],
    ["declaração sem data", "declaracoes", { criterioId: "c" }],
    ["sessão sem treino", "sessoes", { id: 1, data: DEPOIS, academia: PERFIL.academias.padrao, inicioEm: 1 }],
    ["série sem sessão", "series", { id: 1, prescricao: "p", exercicio: "e", ordem: 0, kg: null, reps: null }],
  ])("linha inválida (%s) fica de fora, é contada, e o resto entra", async (_nome, tabela, ruim) => {
    const c = await cenario();
    const boas = c.tabelas[tabela] ?? [];
    const comRuim = { ...c, tabelas: { ...c.tabelas, [tabela]: [...boas, ruim] } };
    const r = await resumirSubstituicao(comRuim);
    if (boas.length > 0) expect(r.linhas.find((l) => l.tabela === tabela)).toMatchObject({ noBackup: boas.length, descartadas: 1 });
    // Sem nenhuma linha boa, a tabela não é restaurada: fica a daqui.
    else expect(r.naoRestauradas).toEqual([{ tabela, rotulo: rotuloDaTabela(tabela), descartadas: 1 }]);
    const antes = await db.table(tabela).count();
    await restaurarBackup(comRuim);
    // O estado ganha o `ultimoBackupEm` do restaurar.
    expect(await db.table(tabela).count()).toBe(boas.length > 0 ? boas.length + (tabela === "estado" ? 1 : 0) : antes);
    expect(await db.medicoes.count()).toBe(2 * N);
    expect((await db.estado.get("som:ligado"))?.valor).toBe(false);
  });
  it("tabelas que não são listas: não é backup, nada muda", async () => {
    const c = await cenario();
    await expect(restaurarBackup({ ...c, tabelas: { ...c.tabelas, medicoes: {} } } as unknown as ConteudoBackup)).rejects.toMatchObject({ tipo: "formato" });
    expect(await db.medicoes.count()).toBe(N + 1);
  });
  it("backup de versão mais nova não muda nada", async () => {
    const c = await cenario();
    await expect(restaurarBackup({ ...c, versaoBanco: db.verno + 1 })).rejects.toMatchObject({ tipo: "versao" });
    expect(await db.medicoes.count()).toBe(N + 1);
  });
  it("duas linhas da mesma medida e data, ou duas fotos da mesma data e vista: fica a de maior id", async () => {
    const c = await cenario();
    const medicoes = [
      { id: 50, medida: IDS[0], valor: 76.2, data: "2027-01-13" },
      { id: 7, medida: IDS[0], valor: 76.4, data: "2027-01-13" },
      { id: 60, medida: IDS[1], valor: 91, data: "2027-01-13" },
    ];
    const fotos = [fotoSerializada(5, DEPOIS, "frente"), fotoSerializada(2, DEPOIS, "frente"), fotoSerializada(3, DEPOIS, "lado")];
    await restaurarBackup({ ...c, tabelas: { ...c.tabelas, medicoes, fotos } });
    expect((await db.medicoes.where("data").equals("2027-01-13").toArray()).map((m) => [m.id, m.valor])).toEqual([[50, 76.2], [60, 91]]);
    expect((await db.fotos.toArray()).map((f) => [f.id, f.vista])).toEqual([[3, "lado"], [5, "frente"]]);
  });
  it("série repetida (sessão, prescrição, ordem) e id repetido: fica a de maior id, ou a última do arquivo", async () => {
    const c = await cenario();
    const serie = (id: number, kg: number) => ({ id, sessaoId: 1, prescricao: "p", exercicio: "e", ordem: 0, kg, reps: 8 });
    const medicoes = [
      { id: 9, medida: IDS[0], valor: 76.2, data: "2027-01-13" },
      { id: 9, medida: IDS[1], valor: 91, data: "2027-01-20" },
    ];
    const comDup = { ...c, tabelas: { ...c.tabelas, medicoes, series: [serie(8, 20), serie(3, 22), serie(4, 24)] } };
    const r = await resumirSubstituicao(comDup);
    expect(r.linhas.find((l) => l.tabela === "series")?.noBackup).toBe(1);
    expect(r.linhas.find((l) => l.tabela === "medicoes")?.noBackup).toBe(1);
    await restaurarBackup(comDup);
    expect((await db.series.toArray()).map((x) => [x.id, x.kg])).toEqual([[8, 20]]);
    expect((await db.medicoes.toArray()).map((m) => [m.id, m.medida, m.data])).toEqual([[9, IDS[1], "2027-01-20"]]);
  });
  it("restaurar resolve mesmo se a semente falhar depois (os dados já voltaram)", async () => {
    const c = await cenario();
    const semPartida = {
      ...c,
      tabelas: {
        ...c.tabelas,
        medicoes: c.tabelas.medicoes.filter((m) => (m as { data: string }).data !== PERFIL.partida.data),
        estado: c.tabelas.estado.filter((e) => (e as { chave: string }).chave !== "semente:medidas"),
      },
    };
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const semente = vi.spyOn(db.medicoes, "bulkAdd").mockRejectedValue(new Error("x"));
    await expect(restaurarBackup(semPartida)).resolves.toBeUndefined();
    expect(semente).toHaveBeenCalled();
    expect(erro).toHaveBeenCalled();
    expect(await db.medicoes.count()).toBe(N);
    expect((await db.estado.get("ultimoBackupEm"))?.valor).toBe(DEPOIS);
  });
  it("depois de restaurar, a partida é semeada se o backup não a tinha", async () => {
    const c = await cenario();
    const semPartida = {
      ...c,
      tabelas: {
        ...c.tabelas,
        medicoes: c.tabelas.medicoes.filter((m) => (m as { data: string }).data !== PERFIL.partida.data),
        estado: c.tabelas.estado.filter((e) => (e as { chave: string }).chave !== "semente:medidas"),
      },
    };
    await restaurarBackup(semPartida);
    expect(await db.medicoes.where("data").equals(PERFIL.partida.data).count()).toBe(N);
    expect(await db.medicoes.count()).toBe(2 * N);
  });
  it("ida e volta pelo arquivo cifrado", async () => {
    await semearPartida();
    for (const [i, id] of IDS.entries()) await gravarMedicao(id, VALORES_DEPOIS[i], DEPOIS);
    const texto = await (await gerarArquivoDeBackup(DEPOIS, "segredo1")).blob.text();
    await zerar();
    await restaurarBackup(await lerArquivoDeBackup(texto, "segredo1"));
    expect((await db.medicoes.where("data").equals(DEPOIS).toArray()).map((m) => m.valor).sort()).toEqual([...VALORES_DEPOIS].sort());
  });
});

describe("nível aceito (lote 3)", () => {
  it("o nível aceito e o \"Agora não\" vão e voltam no backup cifrado, sem marca de recalcular", async () => {
    await gravarEstado(chaveNivelAceito("ritmo"), 2);
    await gravarEstado(chaveAgoraNao("jogo"), "2026-12-15");
    const texto = await (await gerarArquivoDeBackup(DEPOIS, "segredo1")).blob.text();
    await zerar();
    await restaurarBackup(await lerArquivoDeBackup(texto, "segredo1"));
    expect(await lerEstadoNiveis()).toEqual({ pendente: false, aceitos: { ritmo: 2 }, agoraNao: { jogo: "2026-12-15" }, manter: {} });
  });

  it("backup da versão atual sem nenhum aceito (nunca aceitou nada) não recalcula: tudo no 1, e o app pergunta", async () => {
    await db.declaracoes.put({ criterioId: "ritmo-n2", em: "2026-12-10" });
    const c = await montarBackup(DEPOIS);
    await zerar();
    await restaurarBackup(c);
    expect(await lerEstadoNiveis()).toEqual({ pendente: false, aceitos: {}, agoraNao: {}, manter: {} });
  });

  it("backup da versão atual com os ajustes ilegíveis (naoRestauradas): recalcula, sem usar o aceito nem a marca antiga daqui", async () => {
    await db.declaracoes.put({ criterioId: "jogo-n2", em: "2026-12-10" });
    const c = await montarBackup(DEPOIS);
    const ilegivel: ConteudoBackup = { ...c, tabelas: { ...c.tabelas, estado: [{ chave: 5 }] } };
    await zerar();
    await gravarEstado(chaveNivelAceito("jogo"), 1);
    await gravarEstado("nivel:jogo", 1);
    await restaurarBackup(ilegivel);
    expect(await db.estado.get(CHAVE_RECALCULAR_NIVEIS)).toBeTruthy();
    expect(await db.estado.get("nivel:jogo")).toBeUndefined();
    await recalcularNiveisAceitos(DEPOIS);
    expect((await lerEstadoNiveis()).aceitos.jogo).toBe(2);
  });

  it("backup antigo com a marca d'água antiga: ela vira o aceito", async () => {
    await db.declaracoes.put({ criterioId: "ritmo-n2", em: "2026-12-10" });
    await gravarEstado("nivel:ritmo", 3);
    const c = await montarBackup(DEPOIS);
    await zerar();
    await restaurarBackup({ ...c, versaoBanco: 6 });
    await recalcularNiveisAceitos(DEPOIS);
    expect((await lerEstadoNiveis()).aceitos.ritmo).toBe(3);
  });

  it("backup antigo (v6, sem nível aceito): os aceitos daqui saem e o aceito volta a ser o nível que o backup mostrava", async () => {
    await db.declaracoes.put({ criterioId: "ritmo-n2", em: "2026-12-10" });
    await gravarEstado("som:ligado", false);
    const c = await montarBackup(DEPOIS);
    const antigo: ConteudoBackup = { ...c, versaoBanco: 6 };
    await zerar();
    await gravarEstado(chaveNivelAceito("ritmo"), 3); // o celular de agora tinha outro aceito
    await gravarEstado(chaveNivelAceito("jogo"), 2);
    await restaurarBackup(antigo);
    expect((await lerEstadoNiveis()).pendente).toBe(true);
    expect((await db.estado.get("som:ligado"))?.valor).toBe(false);
    await recalcularNiveisAceitos(DEPOIS);
    const e = await lerEstadoNiveis();
    expect(e.pendente).toBe(false);
    expect(e.aceitos).toMatchObject({ ritmo: 2, jogo: 1 });
  });

  it("backup antigo sem a tabela de ajustes: também recalcula pelos dados restaurados", async () => {
    await db.declaracoes.put({ criterioId: "jogo-n2", em: "2026-12-10" });
    const c = await montarBackup(DEPOIS);
    const { estado: _fora, ...tabelas } = c.tabelas;
    void _fora;
    await zerar();
    await gravarEstado(chaveNivelAceito("ritmo"), 3);
    await restaurarBackup({ ...c, versaoBanco: 6, tabelas });
    expect(await db.estado.get(CHAVE_RECALCULAR_NIVEIS)).toBeTruthy();
    await recalcularNiveisAceitos(DEPOIS);
    expect((await lerEstadoNiveis()).aceitos).toMatchObject({ ritmo: 1, jogo: 2 });
  });
});

describe("comprados e imagens do mural (E5)", () => {
  // Ids inventados, nada do conteúdo dela.
  it("comprados e imagensMural vão e voltam no backup, com o Blob, sem deixadas", async () => {
    await marcarComprado("creme-x", "2026-W51", 35);
    await marcarComprado("lentilha", "2026-W53", 12.5);
    const idImagem = await adicionarImagem("quadro-a", new Blob(["x"], { type: "image/jpeg" }));
    const comprados = await db.comprados.toArray();
    const imagem = (await db.imagensMural.get(idImagem))!;
    // O fake-indexeddb não devolve o Blob com métodos: a leitura da tabela devolve a linha gravada com um Blob de verdade.
    const bytes = new Uint8Array([9, 8, 7, 6]);
    vi.spyOn(db.table("imagensMural"), "toArray").mockResolvedValue([{ ...imagem, blob: new Blob([bytes], { type: "image/jpeg" }) }]);
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    vi.restoreAllMocks();
    expect(deixadas).toEqual([]);
    await zerar();
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    const resumo = await resumirSubstituicao(c);
    expect(resumo.linhas).toContainEqual({ tabela: "comprados", rotulo: "Compras marcadas", noBackup: 2, aqui: 0, descartadas: 0 });
    expect(resumo.linhas).toContainEqual({ tabela: "imagensMural", rotulo: "Imagens do mural", noBackup: 1, aqui: 0, descartadas: 0 });
    // A linha que o restaurar vai gravar: o Blob volta com os mesmos bytes e o mesmo tipo.
    const [volta] = desserializarValor(c.tabelas.imagensMural) as [{ id: number; mural: string; em: string; blob: Blob }];
    expect({ id: volta.id, mural: volta.mural, em: volta.em }).toEqual({ id: idImagem, mural: "quadro-a", em: imagem.em });
    expect(volta.blob).toBeInstanceOf(Blob);
    expect(volta.blob.type).toBe("image/jpeg");
    expect([...new Uint8Array(await volta.blob.arrayBuffer())]).toEqual([...bytes]);
    await restaurarBackup(c);
    expect(await db.comprados.toArray()).toEqual(comprados);
    expect(await db.imagensMural.get(idImagem)).toMatchObject({ id: idImagem, mural: "quadro-a", em: imagem.em });
  });
  it("produto pulado (fila de compra) vai e volta no backup; 'pulado' que não é true fica fora", async () => {
    await marcarPulado("creme-x", "2026-W51");
    await db.comprados.put({ id: "creme-x@2026-W50", produto: "creme-x", semana: "2026-W50", em: "2026-12-14", valor: 0, pulado: "sim" } as never);
    const comprados = (await db.comprados.toArray()).filter((l) => l.semana === "2026-W51");
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([{ tabela: "comprados", rotulo: "Compras marcadas", n: 1 }]);
    await zerar();
    await restaurarBackup(await lerArquivoDeBackup(await blob.text(), "segredo1"));
    expect(await db.comprados.toArray()).toEqual(comprados);
  });
  it("linha de comprados com forma errada fica fora do arquivo e é contada em deixadas, com o rótulo 'Compras marcadas'", async () => {
    await marcarComprado("creme-x", "2026-W51", 35);
    await db.comprados.put({ id: "outra-coisa", produto: "creme-x", semana: "2026-W52", em: "2026-12-21", valor: 35 });
    await db.comprados.put({ id: "creme-x@2026-52", produto: "creme-x", semana: "2026-52", em: "2026-12-21", valor: 35 });
    await db.comprados.put({ id: "creme-x@2026-W50", produto: "creme-x", semana: "2026-W50", em: "2026-12-14", valor: "35" } as never);
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([{ tabela: "comprados", rotulo: "Compras marcadas", n: 3 }]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    expect((c.tabelas.comprados as { id: string }[]).map((l) => l.id)).toEqual(["creme-x@2026-W51"]);
  });
  it("imagem do mural sem Blob ou com data fora do formato fica fora do arquivo, com o rótulo 'Imagens do mural'", async () => {
    vi.spyOn(db.table("imagensMural"), "toArray").mockResolvedValue([
      { id: 1, mural: "quadro-a", em: "2026-12-18", blob: "não é imagem" },
      { id: 2, mural: "quadro-a", em: 1766000000000, blob: new Blob(["x"]) },
      { id: 3, mural: "quadro-a", em: "2026-12-18", blob: new Blob(["y"], { type: "image/jpeg" }) },
    ]);
    const { blob, deixadas } = await gerarArquivoDeBackup(DEPOIS, "segredo1");
    expect(deixadas).toEqual([{ tabela: "imagensMural", rotulo: "Imagens do mural", n: 2 }]);
    const c = await lerArquivoDeBackup(await blob.text(), "segredo1");
    expect((c.tabelas.imagensMural as { id: number }[]).map((l) => l.id)).toEqual([3]);
  });
  it("na restauração, comprado de forma errada é descartado e contado", async () => {
    const c = await montarBackup(DEPOIS);
    const comprados = [
      { id: "creme-x@2026-W51", produto: "creme-x", semana: "2026-W51", em: "2026-12-18", valor: 35 },
      { id: "creme-x@2026-W52", produto: "lentilha", semana: "2026-W52", em: "2026-12-21", valor: 9 },
    ];
    const r = await resumirSubstituicao({ ...c, tabelas: { ...c.tabelas, comprados } });
    expect(r.linhas).toContainEqual({ tabela: "comprados", rotulo: "Compras marcadas", noBackup: 1, aqui: 0, descartadas: 1 });
  });
});

describe("lembrete", () => {
  it("lembrete: nunca fez ou 15 dias vencem", () => {
    expect(INTERVALO_BACKUP_DIAS).toBe(15);
    expect(backupVencido(null, "2026-12-16")).toBe(true);
    expect(backupVencido("2026-12-01", "2026-12-16")).toBe(true);
    expect(backupVencido("2026-12-02", "2026-12-16")).toBe(false);
  });
  it("data corrompida ou no futuro também vence", () => {
    expect(backupVencido("lixo", "2026-12-16")).toBe(true);
    expect(backupVencido("2026-1-x", "2026-12-16")).toBe(true);
    expect(backupVencido("2026-12-20", "2026-12-16")).toBe(true);
    expect(diasSemBackup("lixo", "2026-12-16")).toBeNull();
  });
  it("dias sem backup", () => {
    expect(diasSemBackup(null, "2026-12-16")).toBeNull();
    expect(diasSemBackup("2026-12-16", "2026-12-16")).toBe(0);
    expect(diasSemBackup("2026-12-26", "2027-01-02")).toBe(7);
  });
});
