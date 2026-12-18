import { useRef, useState } from "react";
import { PERFIL } from "@perfil";
import type { Vista } from "../../catalogo/tipos";
import { VISTAS, type Foto } from "../../dados/fotos";
import { salvarFoto } from "../../medir/foto";
import { hojeDeMedir } from "../../rotina/data";
import { useDesfazer } from "../../ui/Desfazer";
import { FotoBlob } from "../../ui/FotoBlob";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Toque } from "../../ui/Toque";

export type FotosPorVista = Partial<Record<Vista, Foto>>;

const ROTULO: Readonly<Record<Vista, string>> = { frente: "Frente", lado: `Lado (${PERFIL.medir.fotos.lado})`, tras: "Costas" };

interface Props {
  fotos: FotosPorVista;
  /** Data das fotos novas; sem ela, o dia de medir (`hojeDeMedir`). Trocar mantém a data da foto trocada. */
  data?: string;
  /** Miniaturas desfocadas, pra quando a tela é a do Progresso. Nítida só em /medir. */
  desfocar?: boolean;
  /** Nome da lista; dentro da galeria (que já se chama "Fotos"), o do dia. */
  rotulo?: string;
}

/** Um cartão por vista. Cada foto é guardada na hora, só neste aparelho. */
export function CartoesFotos({ fotos, data, desfocar, rotulo = "Fotos" }: Props) {
  return (
    <ul aria-label={rotulo} className="grid grid-cols-3 gap-2">
      {VISTAS.map((vista) => (
        <CartaoFoto key={vista} vista={vista} foto={fotos[vista]} data={data} desfocar={desfocar} />
      ))}
    </ul>
  );
}

function CartaoFoto({ vista, foto, data, desfocar }: { vista: Vista; foto?: Foto; data?: string; desfocar?: boolean }) {
  const { avisar } = useDesfazer();
  const entrada = useRef<HTMLInputElement>(null);
  const [salvando, setSalvando] = useState(false);
  const rotulo = ROTULO[vista];
  const acao = salvando ? "Salvando" : foto ? "Trocar" : "Adicionar";
  const acaoNaVista = `${acao} ${rotulo.toLowerCase()}`;

  async function receber(arquivo: File | undefined) {
    if (!arquivo) return; // fechou a câmera ou a galeria sem escolher
    setSalvando(true);
    try {
      await salvarFoto(foto?.data ?? data ?? hojeDeMedir(), vista, arquivo);
    } catch {
      avisar(AVISO_FALHA_AO_SALVAR);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <li className="relative flex min-w-0 flex-col gap-1.5 rounded-2xl bg-card p-2">
      <p className="text-center text-xs font-semibold leading-tight">{rotulo}</p>
      <div className="mt-auto aspect-[3/4] overflow-hidden rounded-xl bg-creme">
        {foto && <FotoBlob blob={foto.blob} chave={foto.id} alt="" className={`h-full w-full object-cover ${desfocar ? "scale-110 blur-md" : ""}`} />}
      </div>
      {/* Sem `capture`: o celular oferece a câmera e a galeria. O botão abaixo é quem aciona, então o
          input some da tela, do Tab e do leitor de tela. */}
      <input
        ref={entrada}
        type="file"
        accept="image/*"
        data-testid={`entrada-${vista}`}
        hidden
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = ""; // a mesma foto pode ser escolhida de novo
          void receber(arquivo);
        }}
      />
      <Toque
        onPress={() => entrada.current?.click()}
        disabled={salvando}
        aria-label={acaoNaVista}
        className="w-full rounded-xl bg-creme px-1 text-center text-xs font-bold text-texto"
      >
        {acao}
      </Toque>
      <span role="status" className="sr-only">
        {salvando ? acaoNaVista : ""}
      </span>
    </li>
  );
}
