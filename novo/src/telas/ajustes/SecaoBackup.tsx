import { useRef, useState } from "react";
import { gravarEstado, useEstadoOuCarregando } from "../../dados/estado";
import { iniciarSom } from "../../dados/som";
import { exportarArquivo, type ModoExportar } from "../../medir/arquivo";
import {
  ErroBackup, gerarArquivoDeBackup, lerArquivoDeBackup, restaurarBackup, resumirSubstituicao, rotuloDaTabela, type ConteudoBackup,
  type Deixada, type LinhaResumo, type NaoRestaurada,
} from "../../medir/backup";
import { diasSemBackup } from "../../medir/backup-lembrete";
import { marcarRestaurado } from "../../medir/restaurado";
import { useHoje } from "../../rotina/useHoje";
import { AVISO_FALHA_AO_SALVAR } from "../../ui/texto";
import { Toque } from "../../ui/Toque";
import { Secao } from "./Secao";

const SENHA_MIN = 6;
const BOTAO = "w-full rounded-xl px-4 text-center font-bold";
// Desabilitado ("Gerando…") vira neutro: o vermelho a 60% sobre o branco lia como rosa.
const BOTAO_ACAO = `${BOTAO} bg-acao text-card disabled:bg-trilho disabled:text-texto-secundario`;
const CAMPO =
  "min-h-toque w-full min-w-0 rounded-xl bg-creme px-3 py-2 text-base text-texto outline-none focus:ring-2 focus:ring-acao";

const dataCompleta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
const mensagemDe = (e: unknown, padrao: string) => (e instanceof ErroBackup ? e.message : padrao);

function textoUltimo(ultimo: string | null, hoje: string): string {
  const n = diasSemBackup(ultimo, hoje);
  if (n === null) return "nunca";
  if (n < 0) return dataCompleta(ultimo!); // relógio errado: diz a data, não inventa "nunca"
  if (n === 0) return "hoje";
  return n === 1 ? "há 1 dia" : `há ${n} dias`;
}

const linhasIlegiveis = (n: number) => (n === 1 ? "1 linha ilegível fica de fora" : `${n} linhas ilegíveis ficam de fora`);
/** "Fotos: 2 ficaram de fora do backup: não deu pra ler." O backup saiu; o que faltou é dito, sem esconder. */
const textoDeixada = ({ rotulo, n }: Deixada) => `${rotulo}: ${n} ${n === 1 ? "ficou" : "ficaram"} de fora do backup: não deu pra ler.`;

type Aviso = { texto: string; erro: boolean } | null;

/** Onde ter mais aqui do que no arquivo quer dizer perder medida ou foto ao restaurar. */
const SOME_DAQUI: ReadonlySet<string> = new Set(["medicoes", "fotos"]);

const AVISO_DOWNLOADS =
  "O arquivo ficou na pasta Downloads deste celular. Mande pro Drive ou pro seu e-mail: se o celular sumir, ele some junto.";

interface Gerado { nome: string; blob: Blob; deixadas: Deixada[] }

/**
 * Dois toques: "Gerar backup" monta o arquivo (cifrar demora e gastaria o gesto); "Compartilhar" e "Salvar no
 * celular" entregam com um toque novo. `ultimoBackupEm` só quando o arquivo saiu de fato.
 */
function Exportar() {
  const hoje = useHoje();
  const ultimo = useEstadoOuCarregando<string | null>("ultimoBackupEm", null);
  const [senha, setSenha] = useState("");
  const [repita, setRepita] = useState("");
  const [gerando, setGerando] = useState(false);
  const [gerado, setGerado] = useState<Gerado | null>(null);
  // A folha de compartilhar pode nunca responder (ou abrir atrás): enquanto isso, os dois botões seguem valendo.
  const [compartilhando, setCompartilhando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);
  const tentativa = useRef(0);

  function mudarSenha(mudar: (v: string) => void, v: string) {
    mudar(v);
    setGerado(null); // arquivo de outra senha não serve
    setCompartilhando(false);
  }

  async function gerar() {
    if (senha.length < SENHA_MIN) return setAviso({ texto: "Use pelo menos 6 caracteres.", erro: true });
    if (senha !== repita) return setAviso({ texto: "As senhas não batem.", erro: true });
    setAviso(null);
    setGerado(null);
    setGerando(true);
    try {
      setGerado(await gerarArquivoDeBackup(hoje, senha));
    } catch (e) {
      setAviso({ texto: mensagemDe(e, "Não deu pra gerar o backup. Tenta de novo."), erro: true });
    } finally {
      setGerando(false);
    }
  }

  async function entregar(modo: ModoExportar) {
    if (!gerado) return;
    const minha = ++tentativa.current;
    if (modo === "share") setCompartilhando(true);
    let r: Awaited<ReturnType<typeof exportarArquivo>>;
    try {
      r = await exportarArquivo(gerado.nome, gerado.blob, modo);
    } catch {
      if (minha === tentativa.current) setCompartilhando(false);
      return setAviso({ texto: "Não deu pra entregar o arquivo. Tenta salvar no celular.", erro: true });
    }
    // Ela já tentou de outro jeito: a resposta velha não apaga o que a nova disse.
    if (minha !== tentativa.current) return;
    setCompartilhando(false);
    if (r === "cancelado") return; // fechou a folha: não conta, e não é erro
    try {
      await gravarEstado("ultimoBackupEm", hoje);
    } catch {
      return setAviso({ texto: AVISO_FALHA_AO_SALVAR, erro: true });
    }
    setAviso(r === "baixado" ? { texto: AVISO_DOWNLOADS, erro: false } : null);
  }

  return (
    <div className="space-y-2">
      <p className="text-sm">
        Seus dados e fotos só existem neste celular. O backup é um arquivo protegido por senha que você guarda onde quiser (Drive,
        e-mail pra você).
      </p>
      <p className="text-sm font-bold">Sem a senha, o backup não abre. Anote a senha num lugar seguro.</p>
      <label className="block space-y-1 text-sm font-semibold">
        <span>Senha</span>
        <input
          type="password"
          autoComplete="new-password"
          value={senha}
          onChange={(e) => mudarSenha(setSenha, e.target.value)}
          className={CAMPO}
        />
      </label>
      <label className="block space-y-1 text-sm font-semibold">
        <span>Repita a senha</span>
        <input
          type="password"
          autoComplete="new-password"
          value={repita}
          onChange={(e) => mudarSenha(setRepita, e.target.value)}
          className={CAMPO}
        />
      </label>
      {gerado && gerado.deixadas.length > 0 && (
        <div role="alert" className="space-y-1 text-sm font-semibold text-acao">
          {gerado.deixadas.map((d) => (
            <p key={d.tabela}>{textoDeixada(d)}</p>
          ))}
        </div>
      )}
      {gerado ? (
        <>
          <Toque onPress={() => void entregar("share")} className={BOTAO_ACAO}>
            Compartilhar (Drive, e-mail)
          </Toque>
          <Toque onPress={() => void entregar("download")} className={`${BOTAO} bg-creme text-texto`}>
            Salvar no celular
          </Toque>
          {compartilhando && <p className="text-sm text-texto-secundario">Se a folha não abriu, salve no celular.</p>}
        </>
      ) : (
        <Toque onPress={() => void gerar()} disabled={gerando} className={BOTAO_ACAO}>
          {gerando ? "Gerando…" : "Gerar backup"}
        </Toque>
      )}
      {aviso && (
        <p role={aviso.erro ? "alert" : "status"} className={`text-sm font-semibold ${aviso.erro ? "text-acao" : ""}`}>
          {aviso.texto}
        </p>
      )}
      <p className="text-sm text-texto-secundario">{ultimo === undefined ? "\u00a0" : `Último backup: ${textoUltimo(ultimo, hoje)}`}</p>
    </div>
  );
}

interface Lido {
  dadosDoArquivo: ConteudoBackup;
  linhas: LinhaResumo[];
  ignoradas: string[];
  naoRestauradas: NaoRestaurada[];
  criadoEm: string;
}

function Importar({ onRestaurado }: { onRestaurado: () => void }) {
  const entrada = useRef<HTMLInputElement>(null);
  const [senha, setSenha] = useState("");
  const [lendo, setLendo] = useState(false);
  const [lido, setLido] = useState<Lido | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [restaurando, setRestaurando] = useState(false);
  const [aviso, setAviso] = useState<Aviso>(null);

  function escolher() {
    if (!senha) return setAviso({ texto: "Digite a senha do backup antes de escolher o arquivo.", erro: true });
    setAviso(null);
    entrada.current?.click();
  }

  async function ler(arquivo: File | undefined) {
    if (!arquivo) return;
    setLendo(true);
    setLido(null);
    setConfirmando(false);
    setAviso(null);
    try {
      const dadosDoArquivo = await lerArquivoDeBackup(await arquivo.text(), senha);
      setLido({ dadosDoArquivo, ...(await resumirSubstituicao(dadosDoArquivo)) });
    } catch (e) {
      setAviso({ texto: mensagemDe(e, "Não deu pra ler esse arquivo."), erro: true });
    } finally {
      setLendo(false);
    }
  }

  function cancelar() {
    setLido(null);
    setConfirmando(false);
  }

  async function substituir() {
    if (!lido) return;
    setRestaurando(true);
    try {
      await restaurarBackup(lido.dadosDoArquivo);
      // A preferência de som vive em memória desde a abertura: só assim a restaurada vale sem reabrir o app.
      await iniciarSom();
      setLido(null);
      setConfirmando(false);
      setSenha("");
      setAviso({ texto: "Backup restaurado.", erro: false });
      marcarRestaurado(); // se a trava levar pra /medir agora, o aviso aparece lá
      onRestaurado();
    } catch (e) {
      setAviso({ texto: mensagemDe(e, "Não deu pra restaurar. Nada mudou."), erro: true });
    } finally {
      setRestaurando(false);
    }
  }

  return (
    <div className="space-y-2 border-t border-divisoria pt-3">
      <label className="block space-y-1 text-sm font-semibold">
        <span>Senha do backup</span>
        <input type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} className={CAMPO} />
      </label>
      {/* Sem `accept`: no APK ele quebra o seletor de arquivos. A leitura confere o conteúdo, não a extensão. */}
      <input
        ref={entrada}
        type="file"
        data-testid="entrada-backup"
        hidden
        onChange={(e) => {
          const arquivo = e.target.files?.[0];
          e.target.value = ""; // o mesmo arquivo pode ser escolhido de novo
          void ler(arquivo);
        }}
      />
      <Toque onPress={escolher} disabled={lendo || restaurando} className={`${BOTAO} bg-creme text-texto`}>
        {lendo ? "Lendo…" : "Restaurar de um arquivo"}
      </Toque>
      {aviso && (
        <p role={aviso.erro ? "alert" : "status"} className={`text-sm font-semibold ${aviso.erro ? "text-acao" : ""}`}>
          {aviso.texto}
        </p>
      )}
      {lido && (
        <div role="group" aria-label="Vai substituir" className="space-y-2 rounded-xl bg-creme p-3">
          <p className="font-bold">Vai substituir</p>
          <p className="text-sm text-texto-secundario">Backup de {dataCompleta(lido.criadoEm)}</p>
          <ul className="space-y-1 text-sm">
            {lido.linhas.map((l) => (
              <li key={l.tabela}>
                <p>{`${l.rotulo}: ${l.noBackup} no arquivo · ${l.aqui} aqui`}</p>
                {l.descartadas > 0 && <p className="text-texto-secundario">{linhasIlegiveis(l.descartadas)}</p>}
              </li>
            ))}
            {lido.naoRestauradas.map((t) => (
              <li key={t.tabela}>
                <p>{`${t.rotulo}: nada legível no arquivo; as daqui ficam como estão.`}</p>
              </li>
            ))}
          </ul>
          {lido.linhas.some((l) => SOME_DAQUI.has(l.tabela) && l.aqui > l.noBackup) && (
            <p className="text-sm font-semibold">O que está neste celular e não está no arquivo some.</p>
          )}
          {lido.ignoradas.length > 0 && (
            <p className="text-sm text-texto-secundario">
              {`Ficam de fora (este app não tem onde guardar): ${lido.ignoradas.map(rotuloDaTabela).join(", ")}`}
            </p>
          )}
          {confirmando ? (
            <>
              <p role="alert" className="text-sm font-semibold">
                Tudo o que está neste celular vai ser trocado pelo que está no arquivo. Não tem volta.
              </p>
              <Toque onPress={() => void substituir()} disabled={restaurando} className={BOTAO_ACAO}>
                Sim, substituir tudo
              </Toque>
            </>
          ) : (
            <Toque onPress={() => setConfirmando(true)} className={BOTAO_ACAO}>
              Substituir tudo
            </Toque>
          )}
          <Toque onPress={cancelar} disabled={restaurando} className={`${BOTAO} bg-card text-texto`}>
            Cancelar
          </Toque>
        </div>
      )}
    </div>
  );
}

/** Exportar e restaurar o backup cifrado. Âncora `#backup` (o lembrete do Progresso traz pra cá). */
export function SecaoBackup({ onRestaurado }: { onRestaurado: () => void }) {
  return (
    <Secao titulo="Backup" id="backup">
      <Exportar />
      <Importar onRestaurado={onRestaurado} />
    </Secao>
  );
}
