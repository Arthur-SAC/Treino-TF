import { PERFIL } from "@perfil";
import { db } from "../dados/banco";
import { lerEstado } from "../dados/estado";
import { lerMarcadas } from "../dados/marcacoes";
import { lerRampaDoSono } from "../dados/sono";
import { proximaMedicao } from "../medir/situacao";
import { dataDaNoite, dataDeMedir, dataLocal } from "../rotina/data";
import type { EstadoLembretes } from "./tipos";

// O retrato do estado que o planejador recebe (E6, Task 23; port de src/lib/lembretes/estado.ts). Só lê; nunca grava.
// As três datas saem do mesmo instante `agora`, pelas mesmas contas do app: o hoje de `hojeISO`, a noite de
// `hojeDaNoite` (a luz apagada à 00:30 é da noite anterior) e o dia de medir de `hojeDeMedir` (que vira às 4h).
//
// - `feitosHoje`/`feitosNaNoite`: as marcações dessas duas datas;
// - `treinouHoje`: uma sessão concluída hoje (o rascunho não conta);
// - `rampa`: `lerRampaDoSono()`, que nunca grava (sem início, a semana 0);
// - `proximoMedir`: `proximaMedicao(<dia de medir>)`, com o dia escolhido, `diaDeMedirDesde`, adiamento e pesagem
//   pulada já considerados. Se o banco falhar aqui, `null`: sem lembrete de medir naquele agendamento, nunca um palpite.

export async function carregarEstado(agora: Date): Promise<EstadoLembretes> {
  const hoje = dataLocal(agora);
  const noite = dataDaNoite(agora.getTime());
  const [faseAtual, feitosHoje, feitosNaNoite, sessoes, rampa, proximoMedir] = await Promise.all([
    lerEstado<string>("faseAtual", PERFIL.faseInicial),
    lerMarcadas(hoje),
    lerMarcadas(noite),
    db.sessoes.where("data").equals(hoje).toArray(),
    lerRampaDoSono(),
    proximaMedicao(dataDeMedir(agora.getTime())).catch((e: unknown) => {
      console.error("Lembretes: não deu pra ler a próxima medição; sem lembrete de medir neste agendamento.", e);
      return null;
    }),
  ]);
  return { faseAtual, feitosHoje, feitosNaNoite, treinouHoje: sessoes.some((s) => s.fimEm !== undefined), rampa, proximoMedir };
}
