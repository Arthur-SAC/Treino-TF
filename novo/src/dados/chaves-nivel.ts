// As chaves do nível aceito na tabela `estado`. Sem import: o banco (upgrade v7) e o backup leem daqui sem ciclo.

/** O nível aceito do atributo (inteiro ≥ 1; ausente = 1). */
export const PREFIXO_NIVEL_ACEITO = "nivelAceito:";
/** A data (AAAA-MM-DD) do último "Agora não" do aviso de subir do atributo. */
export const PREFIXO_AGORA_NAO = "nivelAgoraNao:";
/** A data (AAAA-MM-DD) do último "Manter" da pergunta de voltar do atributo. */
export const PREFIXO_MANTER = "nivelManter:";
/** A marca d'água antiga (E2, `useSubiuDeNivel`): o maior nível já comemorado. Só o recálculo lê, como piso. */
export const PREFIXO_MARCA_ANTIGA = "nivel:";
/** A comemoração do último aceite que ela ainda não viu: `{ atributo, nivel }`. Apagada no visto e no desfazer. */
export const CHAVE_COMEMORAR_NIVEL = "nivelComemorar";
/**
 * Marca de "recalcular": o aceito de cada atributo sem registro é recalculado (regra em `recalcularNiveisAceitos`).
 * Gravada pelo upgrade v7 (quem já tinha dados) e pelo restaurar de backup sem nível aceito; apagada ao recalcular.
 */
export const CHAVE_RECALCULAR_NIVEIS = "nivelAceito-recalcular";

/** A versão do banco que trouxe o nível aceito: backup de antes dela não tem aceito e é recalculado ao restaurar. */
export const VERSAO_BANCO_NIVEL_ACEITO = 7;

export const chaveNivelAceito = (atributo: string) => `${PREFIXO_NIVEL_ACEITO}${atributo}`;
export const chaveAgoraNao = (atributo: string) => `${PREFIXO_AGORA_NAO}${atributo}`;
export const chaveManter = (atributo: string) => `${PREFIXO_MANTER}${atributo}`;
export const chaveMarcaAntiga = (atributo: string) => `${PREFIXO_MARCA_ANTIGA}${atributo}`;
