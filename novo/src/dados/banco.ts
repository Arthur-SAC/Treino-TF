import Dexie, { type Table } from "dexie";
import { PERFIL } from "@perfil";
import { traduzirEstado, traduzirSessao } from "./academias-renomeadas";
import { CHAVE_RECALCULAR_NIVEIS, VERSAO_BANCO_NIVEL_ACEITO } from "./chaves-nivel";
import type { Id } from "../catalogo";
import type { ConfigLembrete } from "../nativo/tipos";
import type { Serie, Sessao } from "../treino/tipos";
import type { Comprado } from "./compras";
import type { Foto } from "./fotos";
import type { Medicao } from "./medicoes";
import type { ImagemMural } from "./mural";

export interface Marcacao { id: string /* `${itemId}@${data}` */; itemId: Id; data: string }
export interface Declaracao { criterioId: Id; em: string /* AAAA-MM-DD */ }
export interface Estado { chave: string; valor: unknown }

export type BancoNovo = Dexie & {
  marcacoes: Table<Marcacao, string>;
  declaracoes: Table<Declaracao, Id>;
  estado: Table<Estado, string>;
  sessoes: Table<Sessao, number>;
  series: Table<Serie, number>;
  medicoes: Table<Medicao, number>;
  fotos: Table<Foto, number>;
  comprados: Table<Comprado, string>;
  imagensMural: Table<ImagemMural, number>;
  lembretes: Table<ConfigLembrete, string>;
};

export const db = new Dexie("trein-novo") as BancoNovo;

// Esta versão nunca é editada depois de publicada: mudança de esquema vira version(2) etc.
db.version(1).stores({
  marcacoes: "id, itemId, data",
  declaracoes: "criterioId, em",
  estado: "chave",
});

// E3: sessões de treino e séries. Só acrescenta tabelas; as da versão 1 seguem como estão.
db.version(2).stores({
  sessoes: "++id, treino, data, fimEm",
  series: "++id, sessaoId, [sessaoId+prescricao+ordem], exercicio, feitoEm",
});

// E4: medições e fotos. O Blob da foto fica num campo não indexado.
db.version(3).stores({
  medicoes: "++id, data, [medida+data]",
  fotos: "++id, data, [data+vista]",
});

// E5: comprados por semana e imagens do mural. A lista de compras nunca é gravada (é derivada do catálogo);
// o Blob da imagem fica num campo não indexado, como o das fotos.
db.version(4).stores({
  comprados: "id, produto, semana",
  imagensMural: "++id, mural, em",
});

// E6: a configuração dos lembretes, uma linha por tipo ("geral" liga e desliga todos). Só o que ela ajustou; o resto
// vem do padrão do perfil (dados/lembretes.ts mescla).
db.version(5).stores({
  lembretes: "id",
});

// Revisão da E6: academia renomeada no perfil (`PERFIL.academias.renomeadas`). Sem mudança de esquema; o upgrade
// traduz o id antigo na academia atual, nas chaves das variantes (a chave primária muda: apaga e grava) e nas sessões.
db.version(6)
  .stores({})
  .upgrade(async (tx) => {
    const mapa = PERFIL.academias.renomeadas;
    if (!mapa || Object.keys(mapa).length === 0) return;
    const estado = tx.table<Estado, string>("estado");
    for (const l of await estado.toArray()) {
      const nova = traduzirEstado(l, mapa);
      if (nova.chave !== l.chave) await estado.delete(l.chave);
      if (nova !== l) await estado.put(nova);
    }
    await tx.table("sessoes").toCollection().modify((s: Record<string, unknown>) => {
      Object.assign(s, traduzirSessao(s, mapa));
    });
  });

// Lote 3 (decisão dela, 2026-12-21): subir de nível pede aceite e o nível que vale passa a ser o aceito
// (`nivelAceito:<id>`). Sem mudança de esquema; quem já tinha dados ganha a marca de recalcular, e a primeira leitura
// grava como aceito o nível que ela via (dados/niveis.ts): nada desce na tela. Instalação nova não passa por aqui
// (começa no 1 e pergunta). A conta precisa do catálogo e de várias tabelas, por isso fica fora do upgrade.
db.version(VERSAO_BANCO_NIVEL_ACEITO) // 7
  .stores({})
  .upgrade(async (tx) => {
    await tx.table<Estado, string>("estado").put({ chave: CHAVE_RECALCULAR_NIVEIS, valor: true });
  });
