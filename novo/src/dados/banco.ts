import Dexie, { type Table } from "dexie";
import type { Id } from "../catalogo";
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
