# Perfil separado do motor — design

Data: 2026-12-17. Branch: `feat/app-novo`. Aprovado na conversa: jeito 1 (pasta de perfil no mesmo projeto) e a ordem abaixo.

## Por quê

1. **Tudo que é dela num lugar só, governado pelo objetivo.** Hoje o conteúdo já mora quase todo em `novo/src/catalogo/conteudo/` e `novo/src/objetivo/metas.ts`, mas sobram pedaços dela no motor (nomes das academias, fase inicial, filtro de discrição, cores, ícones por atributo). Ela pediu (2026-12-17) que o objetivo mande sempre; ter o perfil inteiro numa pasta torna isso verificável.
2. **Um app irmão para outra pessoa**, com objetivos diferentes (pode querer o oposto: ombro largo, menos quadril), feito copiando o motor para **outro repositório** e escrevendo outro perfil. Nada dela vai para o outro app e nada do outro vem para o dela.

## Metas

- Uma pasta de perfil (`novo/src/perfil/`) com **tudo** que é específico dela: objetivo e números (`metas.ts`), fases, atributos, critérios, itens, instruções, exercícios e treinos, academias (ids, nomes visíveis, padrão), medidas usadas, fase inicial, cores do tema (incluindo a regra "rosa nunca"), filtro de discrição (`EXPOE`), mapa de ícones por id de conteúdo, e as regras do objetivo codificadas (faixas semanais por grupo, lista do que evitar).
- O motor (telas, dados, rotina, treino, ui) lê o perfil **só por uma entrada** (`@perfil`), um objeto tipado `Perfil`. Nenhum arquivo do motor cita id, nome ou número do conteúdo dela.
- Um teste de fronteira garante isso: nenhum arquivo fora de `perfil/` importa arquivos internos do perfil, e nenhum literal de id do perfil (fase, atributo, item, exercício, academia) aparece no motor.
- Para ela, **nada muda**: mesmas telas, mesmo comportamento, mesmos ids, mesmo banco. Todos os testes atuais passam.

## Não-metas

- Vários perfis no mesmo app, troca de perfil em tempo de execução, login.
- Motor como pacote separado (fica para depois, se os dois apps crescerem).
- Criar o app irmão agora. Esta entrega só deixa o motor pronto para ser copiado.
- Mudar conteúdo. O conteúdo novo de todas as fases é da entrega 6.

## Anti-metas (falha mesmo se funcionar)

- Qualquer dado dela no motor depois da entrega (o teste de fronteira tem de pegar).
- Migração do banco ou id mudado: o banco no celular dela não pode perder nada.
- Mudança visível para ela.
- Dados de outra pessoa neste repositório (público). O perfil do app irmão nunca entra aqui.

## Restrições

- Repositório público: nada pessoal em `novo/src` além do que já está em `metas.ts` (contrato).
- Contrato `docs/superpowers/plans/2026-12-16-app-novo-contratos.md` atualizado com a fronteira e o tipo `Perfil`; planos E4–E7 passam a escrever conteúdo dentro do perfil.
- Regras já vigentes continuam: números-alvo só em `metas.ts` (agora dentro do perfil), relógio só em `rotina/data.ts`, tokens de cor sem hex fora do tema.

## Jeitos considerados

1. **Pasta de perfil no mesmo projeto (escolhido).** Simples, um alias de build e um teste de fronteira. Custo: os apps ficam independentes; melhoria no motor de um é copiada à mão para o outro.
2. **Motor como pacote separado** usado pelos dois apps. Atualiza os dois de uma vez, mas exige um terceiro projeto, versões e publicação: caro demais para dois usuários hoje.
3. **Copiar tudo depois.** Zero agora, mas até lá haveria muito mais dela no motor e risco de vazar para o outro app.

## Ordem das entregas (decidida)

1. **Esta entrega (Perfil)**, antes da E4.
2. **E4 e E5** como planejadas, escrevendo conteúdo no perfil.
3. **E6 ampliada com todas as fases:** treinos de cada fase (Construção com peso livre preferido, decisão dela 2026-12-17) e o conteúdo por fase. Nas fases depois da TH (Adaptação, Forma, Manutenção) o conteúdo é a melhor estimativa de hoje, e o app mostra "revisar com o seu corpo de agora" quando ela chega nelas (decisão dela, 2026-12-17, opção 1).
4. **E7**, a troca.

## Decisões técnicas (minhas, depois da leitura de um revisor)

- **Testes:** os testes que fixam o conteúdo dela (catálogo real, metas, objetivo-treino, treino-conteudo, contexto com dados reais) mudam para junto do perfil (`novo/tests/perfil/`) e importam por `@perfil`; quem copia o motor leva só os testes do motor, que usam catálogo de exemplo (fixture). O teste de fronteira varre o código do motor e os testes do motor; não varre `perfil/` nem `tests/perfil/`.
- **Tudo que tem forma de corpo vem do perfil:** a lista de grupos musculares, as academias (ids, nomes, padrão), a lista de medidas, as faixas semanais, a lista do que evitar e o filtro de discrição. O validador fica genérico e recebe esses dados do perfil. Regra de calendário (fim de semana = sábado e domingo) é do motor.
- **Cores, nome do app e ícones também são do perfil**, resolvidos **na hora do build** (Tailwind, CSS, manifesto e ícones leem o perfil quando o app é gerado). Nada é injetado quando o app abre, então a primeira tela não muda.
- **Chaves gravadas no banco** (`faseAtual`, `faseDesde`, `variante:<academia>:` e as demais) são vocabulário do motor e ficam como estão: nenhuma é renomeada. O que muda é de onde vem o valor padrão (`faseInicial` e `academiaPadrao` do perfil), não a chave.

## O que fica para quem constrói

- Nome exato dos arquivos dentro de `perfil/` e como o alias `@perfil` é configurado (Vite, Vitest, tsconfig).
- Como `Academia`, `IdMedida` e os grupos deixam de ser uniões fixas e passam a vir do perfil sem perder a checagem de tipo.
- Como o teste de fronteira extrai os ids do perfil para procurar no motor.
- A ordem dos commits, desde que cada um deixe tudo verde.
