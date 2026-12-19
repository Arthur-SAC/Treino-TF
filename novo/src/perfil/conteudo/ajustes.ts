import type { Fatia } from "@/catalogo/juntar";
import type { Instrucao } from "@/catalogo/tipos";

// A fatia de /ajustes (E6, Task 24): o guia do "Não perturbe" do Android com o Treino de exceção. É instrução de
// tela (PERFIL.instrucoesDeTela.naoPerturbe): abre numa folha a partir de "Lembretes", só no APK. Franco: o Android
// não deixa app nenhum tocar no silencioso ou no vibrar; o caminho que ele oferece é o Não perturbe com exceção.
// Os nomes dos menus são os do Android em pt-BR; mudam de marca pra marca, por isso a busca na lupa vem primeiro.

const NAO_PERTURBE: Instrucao = {
  praQueServe:
    "Deixar o celular quieto pra tudo, menos pros lembretes do Treino. O Android não deixa nenhuma notificação de app tocar com o celular no silencioso ou no vibrar. O jeito que ele oferece é o Não perturbe com o Treino de exceção.",
  quanto: "Uma vez só, uns 3 minutos. Depois, quando quiser silêncio, ligue o Não perturbe no lugar do silencioso.",
  ajusteAparelho:
    "Os nomes mudam de marca pra marca. Se não achar um item, toque na lupa das Configurações e busque 'Não perturbe' ou 'Exceções'.",
  passos: [
    "Toque em 'Permitir notificações' aqui em Ajustes, se ainda não permitiu.",
    "Abra as Configurações do celular e busque 'Não perturbe' na lupa.",
    "Entre em 'Apps' (no Samsung, 'Notificações de apps'; em outros, 'Exceções' e depois 'Apps').",
    "Toque em 'Adicionar apps' e escolha 'Treino'.",
    "Se o celular perguntar quais notificações, deixe 'Lembretes' ligado.",
    "Volte e deixe o celular no modo Som (ou 'Tocar'), não no vibrar nem no silencioso/mudo.",
    "Suba o volume de notificação até um nível que você escute.",
    "Quando quiser silêncio, ligue o Não perturbe pelo painel de cima da tela.",
  ],
  praRenderMais:
    "Em 'Programações' do Não perturbe, faça ele ligar sozinho nos horários de silêncio (trabalho, noite). Assim você não esquece de trocar.",
  comoSaberSeEstaCerto:
    "Ligue o Não perturbe e toque em 'Testar em 10 s' aqui em Ajustes. A notificação de teste tem que tocar. Uma mensagem de outro app, não.",
  errosComuns: [
    "Celular no vibrar ou no silencioso: aí nem o Treino toca.",
    "Volume de notificação no zero.",
    "Liberar só chamadas e esquecer de adicionar o app.",
    "Economia de bateria fechando o Treino: o lembrete atrasa. Deixe o Treino sem restrição de bateria.",
  ],
  adaptar: {
    maisFacil:
      "Se o seu Android não tiver exceção por app, não há como calar só os outros: deixe no modo Som com o volume de notificação num nível que você escute; os outros apps também vão tocar.",
    maisDificil:
      "Se o seu celular tiver 'Modos' (Android 15 ou mais novo; no Samsung, 'Modos e rotinas'), crie um só pro trabalho, com o Treino de exceção e horário programado.",
  },
};

export const AJUSTES: Fatia = { instrucoes: { "i-nao-perturbe": NAO_PERTURBE } };
