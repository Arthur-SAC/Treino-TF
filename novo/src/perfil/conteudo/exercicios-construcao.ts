import type { Exercicio, Id, Instrucao } from "@/catalogo/tipos";

// Exercícios que entram a partir da Construção (E6, Task 4): peso livre vira o preferido (OBJETIVO §8 item 3) e o
// braço entra leve, só pra força (OBJETIVO §2, decisão dela de 2026-12-17). Valem também nas fases depois da TH.
// Séries, repetições e descanso moram só no Treino; nada disso se repete aqui.

const QUANTO =
  "Carga em que as 1–2 últimas repetições saem difíceis, sem perder a forma. Quando todas as séries chegarem no máximo da faixa, suba o menor degrau de peso.";
const QUANTO_BRACO =
  "Carga em que sobram duas repetições boas no fim da série: é treino de força, não de inchar. Quando todas as séries chegarem no máximo da faixa, suba o menor degrau.";
const SEM_INCHAR =
  "Pare a série com duas repetições sobrando e não faça meias repetições no fim: força vem de carga bem levantada, e o volume baixo segura o braço sem crescer.";

export const EXERCICIOS_CONSTRUCAO: Exercicio[] = [
  { id: "stiff-barra", nome: "Stiff com barra", instrucao: "i-stiff-barra", grupo: "posterior", semParciais: true },
  { id: "extensao-45-gluteo", nome: "Extensão de quadril no banco 45°", instrucao: "i-extensao-45-gluteo", grupo: "gluteo" },
  { id: "pull-through-polia", nome: "Pull-through na polia", instrucao: "i-pull-through-polia", grupo: "gluteo" },
  { id: "remada-halteres-banco", nome: "Remada com halteres apoiada no banco", instrucao: "i-remada-halteres-banco", grupo: "costas" },
  { id: "rosca-martelo", nome: "Rosca martelo com halteres", instrucao: "i-rosca-martelo", grupo: "biceps" },
  { id: "rosca-alternada", nome: "Rosca alternada com halteres", instrucao: "i-rosca-alternada", grupo: "biceps" },
  { id: "rosca-polia", nome: "Rosca na polia", instrucao: "i-rosca-polia", grupo: "biceps" },
  { id: "triceps-corda", nome: "Tríceps na polia com corda", instrucao: "i-triceps-corda", grupo: "triceps" },
  { id: "triceps-coice-halter", nome: "Tríceps coice com halter", instrucao: "i-triceps-coice-halter", grupo: "triceps" },
  { id: "triceps-testa-halteres", nome: "Tríceps testa com halteres", instrucao: "i-triceps-testa-halteres", grupo: "triceps" },
];

export const INSTRUCOES_CONSTRUCAO: Record<Id, Instrucao> = {
  "i-stiff-barra": {
    praQueServe:
      "O mesmo stiff, com barra, pra quando os halteres certos estiverem ocupados. Trabalha a parte de trás da coxa e o bumbum esticando, num movimento de dobrar o quadril.",
    quanto: QUANTO,
    passos: [
      "Pegue a barra no suporte ou no chão, mãos um pouco mais abertas que o quadril, e fique em pé com ela na frente das coxas.",
      "Pés na largura do quadril e joelhos levemente dobrados; eles ficam assim o movimento inteiro.",
      "Empurre o bumbum pra trás, como quem fecha uma porta com ele, deixando o tronco descer com as costas retas.",
      "Desça a barra rente às coxas até sentir a parte de trás da coxa esticar, sem arredondar as costas.",
      "Suba empurrando o quadril pra frente e apertando o bumbum, até ficar em pé.",
    ],
    praRenderMais:
      "A descida acaba quando as costas querem arredondar, não quando a barra chega no chão. Pare a série uma repetição antes de a forma quebrar: aqui não vale ir até a falha.",
    comoSaberSeEstaCerto: "Você sente a parte de trás da coxa esticando na descida e o bumbum apertando na subida. A lombar fica quieta.",
    errosComuns: [
      "Arredonda as costas pra descer mais → desça menos.",
      "A barra se afasta das pernas → deslize rente às coxas.",
      "Dobra muito o joelho e vira agachamento → joelho só levemente dobrado.",
      "Sente a lombar → tire peso e empurre mais o bumbum pra trás.",
    ],
    adaptar: {
      maisFacil: "Barra sem anilha e descida até o joelho.",
      maisDificil: "Anilha maior ou descida em 3 segundos.",
    },
  },

  "i-extensao-45-gluteo": {
    praQueServe:
      "O banco 45° usado pro bumbum, não pra lombar: com as costas de cima arredondadas e os pés virados pra fora, o glúteo faz a subida. Trabalha o bumbum esticado, onde ele cresce bem.",
    quanto: QUANTO,
    ajusteAparelho:
      "Almofada da frente um pouco abaixo do osso do quadril, pra o quadril dobrar livre. Calcanhares presos no rolo de trás, pés virados pra fora, como um V.",
    passos: [
      "Suba no banco com os calcanhares presos no rolo, pés virados pra fora, e o quadril apoiado na almofada.",
      "Cruze os braços no peito e arredonde de leve as costas de cima, queixo pra baixo, olhando pro chão.",
      "Desça o tronco dobrando no quadril até sentir o bumbum e a parte de trás da coxa esticarem.",
      "Suba empurrando o quadril contra a almofada e apertando o bumbum, sem mexer as costas de cima.",
      "Pare quando o corpo ficar em linha reta, sem passar pra trás, e desça de novo.",
    ],
    praRenderMais:
      "Pense em empurrar a almofada com o quadril, não em levantar o peito. Quando sem peso ficar fácil, segure um halter ou uma anilha no peito.",
    evidenciaFraca: true,
    comoSaberSeEstaCerto: "Você sente o bumbum trabalhando na subida, mais que a lombar. As costas de cima ficam arredondadas o tempo todo.",
    errosComuns: [
      "Estica as costas e sente a lombar → arredonde de leve as costas de cima e olhe pro chão.",
      "Passa da linha do corpo lá em cima → pare quando o corpo ficar reto.",
      "Sobe no embalo → suba contando até dois.",
    ],
    adaptar: {
      maisFacil: "Movimento mais curto e sem peso.",
      maisDificil: "Anilha ou halter no peito, ou segure 2 s lá em cima.",
    },
  },

  "i-pull-through-polia": {
    praQueServe:
      "Dobrar o quadril puxando o cabo entre as pernas, de costas pra polia. Trabalha o bumbum com o cabo puxando pra trás o tempo todo, sem carga nas costas.",
    quanto: QUANTO,
    ajusteAparelho:
      "Polia na posição mais baixa, com a corda. Peso no pino da pilha. Fique de costas pra máquina, a dois passos dela, com a corda passando entre as pernas.",
    passos: [
      "De costas pra polia, abaixe e pegue a corda com as duas mãos entre as pernas.",
      "Dê dois passos à frente, pés um pouco mais abertos que o quadril, e fique em pé com o cabo esticado.",
      "Empurre o bumbum pra trás, joelhos levemente dobrados, deixando a corda passar entre as pernas, até sentir a parte de trás da coxa esticar.",
      "Suba empurrando o quadril pra frente e apertando o bumbum, com os braços soltos, só segurando a corda.",
      "Segure um instante em pé e volte devagar.",
    ],
    praRenderMais: "Os braços não puxam nada: são só ganchos. A força vem do quadril indo pra frente.",
    comoSaberSeEstaCerto: "Você sente o bumbum apertando lá em cima e a parte de trás da coxa esticando embaixo. A lombar fica quieta.",
    errosComuns: [
      "Puxa a corda com os braços → braços soltos, o quadril faz o trabalho.",
      "Agacha em vez de dobrar o quadril → joelho só levemente dobrado, bumbum pra trás.",
      "Joga o tronco pra trás no fim → pare em pé, sem inclinar.",
    ],
    adaptar: {
      maisFacil: "Menos peso e descida mais curta.",
      maisDificil: "Suba o peso ou segure 2 s em pé apertando.",
    },
  },

  "i-remada-halteres-banco": {
    praQueServe:
      "Remada com um halter em cada mão, deitada de barriga pra baixo no banco inclinado. Fortalece o meio das costas e desenha a escápula, com o peito apoiado: a lombar fica fora do jogo.",
    quanto: QUANTO,
    passos: [
      "Ajuste o banco inclinado num ângulo baixo e deite de barriga pra baixo, o peito apoiado no alto do encosto.",
      "Pés no chão, um halter em cada mão, braços esticados pra baixo, palmas viradas uma pra outra.",
      "Puxe os halteres levando as escápulas pra trás, na direção da coluna. Os cotovelos sobem a uns 30 a 45° do tronco, sem colar.",
      "Pare quando os cotovelos chegarem na linha do tronco, sem passar dela, e aperte as escápulas por um instante.",
      "Desça devagar até os braços esticarem.",
    ],
    praRenderMais: "Comece cada repetição pelas escápulas, não pelos braços: os braços só terminam o caminho. O peito não sai do banco.",
    comoSaberSeEstaCerto: "Você sente o meio das costas, entre e embaixo das escápulas. O pescoço fica solto.",
    errosComuns: [
      "Levanta o peito do banco pra puxar → tire peso.",
      "Os ombros sobem em direção às orelhas → ombros baixos antes de puxar.",
      "Passa o cotovelo da linha do tronco → pare quando chegar nela.",
    ],
    adaptar: {
      maisFacil: "Halteres mais leves e movimento mais curto.",
      maisDificil: "Halteres mais pesados ou desça contando até três.",
    },
  },

  "i-rosca-martelo": {
    praQueServe:
      "Fortalece a frente do braço e o antebraço, com a pegada de quem segura um martelo. É a força de segurar e levantar alguém no colo, sem engrossar o braço.",
    quanto: QUANTO_BRACO,
    passos: [
      "Em pé, um halter em cada mão, braços soltos ao lado do corpo, palmas viradas pro corpo.",
      "Cotovelos colados na lateral do tronco e ombros baixos.",
      "Dobre os dois cotovelos subindo os halteres até perto dos ombros, sem girar o punho.",
      "Desça devagar até esticar os braços.",
    ],
    praRenderMais: SEM_INCHAR,
    comoSaberSeEstaCerto: "Você sente a frente do braço e o antebraço. O cotovelo não sai do lugar e o tronco não balança.",
    errosComuns: [
      "Balança o tronco pra subir → tire peso.",
      "O cotovelo vai pra frente → cotovelo colado na lateral.",
      "Vai até não aguentar mais → pare com duas repetições sobrando.",
    ],
    adaptar: {
      maisFacil: "Halteres mais leves ou um braço de cada vez.",
      maisDificil: "Halteres mais pesados ou desça contando até três.",
    },
  },

  "i-rosca-alternada": {
    praQueServe:
      "Rosca com halteres, um braço de cada vez, girando a palma pra cima na subida. Força da frente do braço pra levantar e segurar peso.",
    quanto: QUANTO_BRACO,
    passos: [
      "Em pé, um halter em cada mão, braços soltos ao lado do corpo, palmas viradas pro corpo.",
      "Cotovelos colados na lateral do tronco e ombros baixos.",
      "Suba um halter dobrando o cotovelo e girando a palma pra cima no caminho, até perto do ombro.",
      "Desça devagar e suba o do outro braço. Cada braço que sobe é uma repetição daquele lado.",
    ],
    praRenderMais: SEM_INCHAR,
    comoSaberSeEstaCerto: "Você sente a frente do braço. O tronco fica parado e o braço que espera fica esticado.",
    errosComuns: [
      "Balança o tronco pra subir → tire peso.",
      "Desce largando o halter → desça contando até dois.",
      "Vai até não aguentar mais → pare com duas repetições sobrando.",
    ],
    adaptar: {
      maisFacil: "Halteres mais leves ou sentada num banco.",
      maisDificil: "Halteres mais pesados ou desça contando até três.",
    },
  },

  "i-rosca-polia": {
    praQueServe:
      "Rosca na polia baixa, com a barra curta. O cabo puxa o tempo todo, inclusive embaixo, e o peso sobe de degrau em degrau pequeno.",
    quanto: QUANTO_BRACO,
    ajusteAparelho:
      "Polia na posição mais baixa, com a barra curta (reta ou W). Peso no pino da pilha. Fique de frente pra máquina, a um passo dela.",
    passos: [
      "De frente pra polia, segure a barra com as palmas pra cima, mãos na largura dos ombros.",
      "Dê um passo pra trás, fique em pé com os braços esticados e os cotovelos colados na lateral.",
      "Dobre os cotovelos subindo a barra até perto do peito, sem mexer os cotovelos.",
      "Desça devagar até esticar os braços.",
    ],
    praRenderMais: SEM_INCHAR,
    comoSaberSeEstaCerto: "Você sente a frente do braço. O tronco fica parado e os ombros, baixos.",
    errosComuns: [
      "Inclina o tronco pra trás pra subir → tire peso.",
      "Os cotovelos saem pra frente → cotovelos colados na lateral.",
      "Vai até não aguentar mais → pare com duas repetições sobrando.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou desça contando até três.",
    },
  },

  "i-triceps-corda": {
    praQueServe:
      "Fortalece a parte de trás do braço, que estica o cotovelo. É a força de empurrar e de segurar o peso com o braço esticado, sem engrossar o braço.",
    quanto: QUANTO_BRACO,
    ajusteAparelho:
      "Polia na posição mais alta, com a corda. Peso no pino da pilha. Fique de frente pra máquina, a um passo dela.",
    passos: [
      "De frente pra polia, segure a corda com as palmas viradas uma pra outra.",
      "Cotovelos dobrados e colados na lateral do tronco, ombros baixos, tronco levemente inclinado pra frente.",
      "Estique os cotovelos empurrando a corda pra baixo, abrindo um pouco as pontas no fim.",
      "Volte devagar até os antebraços passarem um pouco da altura do cotovelo, sem mexer os cotovelos.",
    ],
    praRenderMais: SEM_INCHAR,
    comoSaberSeEstaCerto: "Você sente a parte de trás do braço. Os cotovelos ficam parados e os ombros não sobem.",
    errosComuns: [
      "Os cotovelos abrem ou sobem → cotovelos colados na lateral e menos peso.",
      "Joga o corpo em cima da corda → tronco parado, só o antebraço mexe.",
      "Vai até não aguentar mais → pare com duas repetições sobrando.",
    ],
    adaptar: {
      maisFacil: "Menos peso e movimento mais curto.",
      maisDificil: "Suba o peso ou volte contando até três.",
    },
  },

  "i-triceps-coice-halter": {
    praQueServe:
      "Tríceps com halter, um braço de cada vez, apoiada no banco. O mesmo trabalho da polia com a corda, pra quando ela estiver ocupada.",
    quanto: QUANTO_BRACO,
    passos: [
      "Apoie o joelho e a mão do mesmo lado num banco reto, costas retas, quase paralelas ao chão.",
      "Segure o halter com a mão livre e suba o cotovelo até o braço de cima ficar colado na lateral, na linha do tronco.",
      "Com o braço de cima parado, estique o cotovelo levando o halter pra trás até o braço ficar reto.",
      "Volte devagar até o antebraço ficar apontado pro chão. Termine um lado e troque.",
    ],
    praRenderMais: SEM_INCHAR,
    comoSaberSeEstaCerto: "Você sente a parte de trás do braço. O braço de cima não sobe nem desce.",
    errosComuns: [
      "O braço de cima cai e vira um balanço → tire peso e prenda o cotovelo na linha do tronco.",
      "Gira o tronco pra levar o halter → peito virado pro chão.",
      "Vai até não aguentar mais → pare com duas repetições sobrando.",
    ],
    adaptar: {
      maisFacil: "Halter mais leve e movimento mais curto.",
      maisDificil: "Halter mais pesado ou segure 1 segundo com o braço reto.",
    },
  },

  "i-triceps-testa-halteres": {
    praQueServe:
      "Tríceps deitada no banco reto, descendo os halteres em direção à testa. Trabalha a parte de trás do braço esticada, sem peso acima da cabeça em pé.",
    quanto: QUANTO_BRACO,
    passos: [
      "Deite no banco reto com um halter em cada mão, braços esticados acima do peito, palmas viradas uma pra outra.",
      "Deixe os braços de cima parados, apontando pro teto ou levemente inclinados pra trás.",
      "Dobre só os cotovelos, descendo os halteres devagar até perto das orelhas.",
      "Estique os cotovelos de volta até os braços ficarem retos acima do peito.",
    ],
    praRenderMais: SEM_INCHAR,
    comoSaberSeEstaCerto: "Você sente a parte de trás do braço. Os cotovelos ficam apontados pro teto, sem abrir pros lados.",
    errosComuns: [
      "Os cotovelos abrem pros lados → aproxime e tire peso.",
      "Os braços de cima mexem e vira supino → só o cotovelo dobra.",
      "Dói o cotovelo → halteres mais leves e descida mais curta.",
    ],
    adaptar: {
      maisFacil: "Halteres mais leves e descida mais curta.",
      maisDificil: "Halteres mais pesados ou desça contando até três.",
    },
  },
};
