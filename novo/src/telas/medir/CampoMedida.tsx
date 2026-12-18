import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { PERFIL, type IdMedida } from "@perfil";
import { CATALOGO } from "../../catalogo";
import { medidaDoCatalogo } from "../../catalogo/consultas";
import { desfazerMedicao, gravarMedicao, historico, type Medicao } from "../../dados/medicoes";
import { formatar, formatarNumero, lerNumero, validarValor } from "../../medir/valor";
import { hojeDeMedir } from "../../rotina/data";
import { useDesfazer } from "../../ui/Desfazer";
import { centralizarAoFocar } from "../../ui/foco";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Toque } from "../../ui/Toque";
import { BOTAO_ACAO, BOTAO_NEUTRO } from "./Etapa";

type Desfazer = () => Promise<void>;

/** Começo de número com a vírgula ou o ponto no fim ("76,"): ela ainda está digitando. */
const PELA_METADE = /^\d+[.,]$/;

/** "Digite só o número (ex.: 76,5)": o exemplo é o número de antes (ou o da partida), com a vírgula à vista. */
function dicaDoFormato(texto: string, base: number): string | null {
  const t = texto.trim();
  if (t === "" || PELA_METADE.test(t) || lerNumero(t) !== null) return null;
  return `Digite só o número (ex.: ${formatarNumero(Math.floor(base) + 0.5)})`;
}
/** Faz `acao` e oferece o "Desfazer" que ela devolve. `false` se falhou (já avisado) ou se era toque duplo. */
export type Gravar = (aviso: string, acao: () => Promise<Desfazer>) => Promise<boolean>;

/** Uma gravação por tela: depois de gravar, só o "Desfazer" libera outra (a tela troca ou fecha em seguida). */
export function useGravar(): Gravar {
  const { avisar } = useDesfazer();
  const ocupada = useRef(false);
  return async (aviso, acao) => {
    if (ocupada.current) return false;
    ocupada.current = true;
    try {
      const desfazer = await acao();
      avisar(aviso, () => {
        ocupada.current = false;
        desfazer().catch(() => avisar(AVISO_FALHA_AO_SALVAR));
      });
      return true;
    } catch {
      ocupada.current = false;
      avisar(AVISO_FALHA_AO_SALVAR);
      return false;
    }
  };
}

interface Props {
  medida: IdMedida;
  gravar: Gravar;
  /** Correção: o valor e a data da medição que já existe. Sem ela, é medição nova, com a data do dia de medir. */
  corrigindo?: { data: string; valor: number };
  onSalvou?: () => void;
}

/** O campo de uma medida: digitar, conferir (faixa e salto) e gravar. */
export function CampoMedida({ medida, gravar, corrigindo, onSalvou }: Props) {
  const { nome, unidade } = medidaDoCatalogo(CATALOGO, medida);
  const [texto, setTexto] = useState(corrigindo ? formatarNumero(corrigindo.valor) : "");
  const [pergunta, setPergunta] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const grupo = useRef<HTMLFormElement>(null);
  const data = corrigindo?.data;

  // O valor anterior entra na conferência: o Salvar espera ele carregar. Na correção, é o de antes daquela data.
  const anterior = useLiveQuery(async () => {
    const h = await historico(medida).catch((): Medicao[] => []);
    return { valor: h.filter((m) => data === undefined || m.data < data).at(-1)?.valor };
  }, [medida, data]);
  const valor = lerNumero(texto);
  const dica = dicaDoFormato(texto, anterior?.valor ?? PERFIL.partida.medidas[medida]);

  // A pergunta não pode ficar atrás do teclado: fecha o teclado e centraliza.
  useEffect(() => {
    if (pergunta === null) return;
    campo.current?.blur();
    grupo.current?.scrollIntoView?.({ block: "center" });
  }, [pergunta]);

  async function salvar(v: number) {
    const gravou = await gravar(`${nome}: ${formatar(v, unidade)}`, async () => {
      const dia = data ?? hojeDeMedir();
      const antes = await gravarMedicao(medida, v, dia);
      return () => desfazerMedicao(medida, dia, antes);
    });
    if (gravou) onSalvou?.();
  }

  function conferir() {
    if (valor === null || !anterior) return;
    const r = validarValor(medida, valor, anterior.valor);
    if (r.ok) void salvar(valor);
    else setPergunta(r.mensagem);
  }

  return (
    <form
      ref={grupo}
      onSubmit={(e: FormEvent) => {
        e.preventDefault(); // o "ok" do teclado vale como Salvar
        conferir();
      }}
      className="space-y-3 rounded-2xl bg-card p-4"
    >
      <div className="flex items-center gap-2">
        <input
          ref={campo}
          aria-label={`${nome}, em ${unidade}`}
          inputMode="decimal"
          enterKeyHint="done"
          autoComplete="off"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setPergunta(null);
          }}
          onFocus={(e) => {
            e.currentTarget.select();
            centralizarAoFocar(e.currentTarget, grupo.current ?? undefined);
          }}
          className="min-h-toque w-full min-w-0 rounded-xl bg-creme px-3 py-2 text-2xl font-semibold tabular-nums text-texto outline-none focus:ring-2 focus:ring-acao"
        />
        <span aria-hidden="true" className="shrink-0 text-lg font-semibold text-texto-secundario">
          {unidade}
        </span>
      </div>
      {/* Sem vermelho: é ajuda pra digitar, não erro. */}
      {dica && <p className="text-sm font-semibold text-texto-secundario">{dica}</p>}
      {anterior?.valor !== undefined && (
        <p className="text-sm text-texto-secundario">{`da última vez: ${formatar(anterior.valor, unidade)}`}</p>
      )}
      {pergunta === null ? (
        <Toque onPress={conferir} disabled={valor === null || !anterior} className={BOTAO_ACAO}>
          Salvar
        </Toque>
      ) : (
        <div className="space-y-2">
          <p role="alert" className="font-semibold">
            {pergunta}
          </p>
          <Toque
            onPress={() => {
              setPergunta(null);
              campo.current?.focus();
            }}
            className={BOTAO_ACAO}
          >
            Corrigir
          </Toque>
          <Toque onPress={() => valor !== null && void salvar(valor)} className={BOTAO_NEUTRO}>
            Está certo, salvar
          </Toque>
        </div>
      )}
    </form>
  );
}
