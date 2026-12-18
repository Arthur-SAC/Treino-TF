import { useLiveQuery } from "dexie-react-hooks";
import { hojeDeMedir } from "../rotina/data";
import { useHoje } from "../rotina/useHoje";
import { proximoDiaDeMedir } from "./calendario";
import { situacaoDoDia, type OpcoesSituacao, type SituacaoMedir } from "./situacao";

/**
 * A situação do dia de medir (vira às 4h, por `hojeDeMedir`); `undefined` enquanto carrega. O resultado vem
 * carimbado com o dia e a opção, pra nunca devolver a situação de ontem. Banco que falha vira `livre` com `falhou`: medir não pode trancar o app.
 */
export function useSituacaoDoDia({ ignorarAdiamento = false }: OpcoesSituacao = {}): SituacaoMedir | undefined {
  const hoje = useHoje(hojeDeMedir);
  const r = useLiveQuery(async () => {
    const situacao = await situacaoDoDia(hoje, { ignorarAdiamento }).catch((erro: unknown): SituacaoMedir => {
      console.error("Situação do dia de medir:", erro);
      return { status: "livre", proximo: proximoDiaDeMedir(hoje), falhou: true };
    });
    return { hoje, ignorarAdiamento, situacao };
  }, [hoje, ignorarAdiamento]);
  return r && r.hoje === hoje && r.ignorarAdiamento === ignorarAdiamento ? r.situacao : undefined;
}
