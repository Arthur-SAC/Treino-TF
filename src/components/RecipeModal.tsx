import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Meal, type MealVariant } from "../lib/db";
import { getActiveMealPlan, EFFORT_LABEL, variantEscolhida, variantDoDia, diasDaOpcao } from "../lib/meal-plan";
import { RecomendadaBadge } from "./RecomendadaBadge";
import { hojeISO } from "../lib/today-date";
import { NaFrente } from "./NaFrente";
import { LISTAS_DE_TROCA, opcoesDaLinha, trocarLinha, agruparPratoEPanela, medidaDaLinha, type ItemDeTroca } from "../lib/listas-de-troca";
import { buildWeeklyShoppingList } from "../lib/shopping-list";

export const MEAL_TYPE_LABEL: Record<Meal["mealType"], string> = {
  cafe: "Café da manhã",
  almoco: "Almoço",
  lanche: "Lanche",
  jantar: "Jantar",
};

const MEAL_INDEX: Record<Meal["mealType"], number> = { cafe: 0, almoco: 1, lanche: 2, jantar: 3 };

/** Card que abre por cima com as três opções da refeição — um acordeão: tocar
 *  numa opção só expande ela (mostra alimentos + modo de preparo), sem gravar
 *  nada. Só o botão "Escolhi essa", dentro da opção expandida, grava a escolha
 *  do dia. Ele grava `checked: false` — escolher a opção não é a mesma coisa
 *  que ter comido, e quem marca a refeição como comida é a caixinha em
 *  /refeicoes-hoje. Por isso a copy está no ato de escolher, não no de comer.
 *  Carrega o plano ativo e a refeição do dia sozinho — usado na tela Hoje e na
 *  tela Refeições, pra receita ficar a um toque de distância. */
export function RecipeModal({ mealType, onClose }: { mealType: Meal["mealType"]; onClose: () => void }) {
  const plan = useLiveQuery(() => getActiveMealPlan(), []);
  const meals = useLiveQuery(() => db.meals.where("date").equals(hojeISO()).toArray(), []);
  const meal = meals?.find((m) => m.mealType === mealType);
  const slot = plan?.slots.find((s) => s.mealType === mealType);
  const variants = slot?.variants ?? [];
  // undefined = nenhuma interação ainda, usa o padrão (a escolhida hoje, ou a
  // opção 1 como sugestão); depois de um toque, guarda a variante expandida
  // explicitamente — é um acordeão, uma expandida por vez.
  const [expandedId, setExpandedId] = useState<string | undefined>(undefined);

  const chosenVariant = variantEscolhida(variants, meal);
  const defaultExpandedId = chosenVariant?.id ?? variantDoDia(variants, new Date(`${hojeISO()}T12:00:00`).getDay())?.id;
  const effectiveExpandedId = expandedId ?? defaultExpandedId;
  const [trocando, setTrocando] = useState<{ vid: string; j: number } | null>(null);
  const naLista = useMemo(() => new Set(plan ? buildWeeklyShoppingList(plan).map((i) => i.item) : []), [plan]);

  /** As linhas que a opção mostra: as da refeição de hoje (com trocas) quando
   *  ela é essa opção, senão as do cardápio. */
  const foodsDe = (v: MealVariant) => (meal && chosenVariant?.id === v.id ? meal.foods : v.foods);

  /** Grava a linha trocada pelo mesmo caminho da escolha da opção: o registro do
   *  dia (db.meals) ganha o novo `foods`. Numa opção que já é a de hoje, mantém
   *  `checked`; numa outra, trocar também escolhe a opção e `checked` volta a
   *  false (comida que ela não comeu não vira "comida"). */
  async function trocar(v: MealVariant, j: number, item: ItemDeTroca) {
    const base = foodsDe(v);
    const foods = base.map((f, i) => (i === j ? trocarLinha(f, item) : f));
    await db.meals.put({
      ...(meal?.id !== undefined ? { id: meal.id } : {}),
      date: hojeISO(),
      mealType,
      foods,
      checked: chosenVariant?.id === v.id ? (meal?.checked ?? false) : false,
      variantId: v.id,
    });
    setTrocando(null);
  }

  /** Grava a escolha do dia. Guarda: se a variante já é a escolhida de hoje,
   *  não regrava e não mexe no `checked` — evita que reabrir o modal só pra
   *  conferir o preparo e tocar de novo derrube o "comido hoje". */
  async function confirmar(variant: MealVariant, jaEscolhida: boolean) {
    if (jaEscolhida) return;
    await db.meals.put({
      ...(meal?.id !== undefined ? { id: meal.id } : {}),
      date: hojeISO(),
      mealType,
      foods: variant.foods,
      checked: false,
      variantId: variant.id,
    });
  }

  // Instalação antiga cujo plano ainda não recebeu o re-seed com `slots`:
  // mantém o comportamento anterior (uma única lista, a da variante 0) em
  // vez de renderizar vazio.
  if (variants.length === 0) {
    const foods = meal?.foods ?? plan?.defaultMeals[MEAL_INDEX[mealType]] ?? [];
    const recipeFoods = foods.filter((f) => f.preparation);
    return (
      <NaFrente>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2a1416]/40 p-4"
        onClick={onClose}
      >
        <div
          className="card w-full max-w-md max-h-[80vh] overflow-y-auto"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex justify-between items-center mb-3">
            <h2 className="font-serif text-xl text-nude">{MEAL_TYPE_LABEL[mealType]}</h2>
            <button type="button" onClick={onClose} aria-label="Fechar" className="text-muted text-lg px-2">✕</button>
          </div>

          <ul className="space-y-1 text-sm text-nude-warm mb-4">
            {agruparPratoEPanela(foods).map((e) =>
              e.tipo === "titulo" ? (
                <li key={`t-${e.texto}`} className="text-muted text-[11px] uppercase tracking-wider pt-1">{e.texto}</li>
              ) : (
                <li key={e.j} className="flex justify-between gap-2">
                  <span>• {e.food.name}</span>
                  <span className="text-nude text-xs whitespace-nowrap">{e.food.qtyG} g</span>
                </li>
              ),
            )}
          </ul>

          {recipeFoods.length > 0 && (
            <>
              <h3 className="text-muted text-xs uppercase tracking-wider mb-2">Modo de preparo</h3>
              <ul className="space-y-3">
                {recipeFoods.map((f, j) => (
                  <li key={j}>
                    <p className="text-nude-warm text-sm font-medium">{f.name}</p>
                    <p className="text-muted text-xs mt-1 leading-relaxed">{f.preparation}</p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>
      </NaFrente>
    );
  }

  return (
    <NaFrente>
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#2a1416]/40 p-4"
      onClick={onClose}
    >
      <div
        className="card w-full max-w-md max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-3">
          <h2 className="font-serif text-xl text-nude">{MEAL_TYPE_LABEL[mealType]}</h2>
          <button type="button" onClick={onClose} aria-label="Fechar" className="text-muted text-lg px-2">✕</button>
        </div>

        <div className="space-y-2">
          {variants.map((v) => {
            const isChosen = chosenVariant?.id === v.id;
            const isExpanded = effectiveExpandedId === v.id;
            const foods = foodsDe(v);
            const recipeFoods = foods.filter((f) => f.preparation);
            return (
              <div
                key={v.id}
                className={`rounded-lg border ${isChosen ? "border-nude" : "border-bg-border"}`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(v.id)}
                  className={`w-full text-left px-3 py-2 text-sm ${
                    isChosen ? "bg-nude/10 text-nude-warm" : "text-muted"
                  }`}
                >
                  {v.label}
                  {v.effort && (
                    <span className="ml-2 text-[10px] uppercase tracking-wider text-muted border border-bg-border rounded px-1.5 py-0.5 align-middle">
                      {EFFORT_LABEL[v.effort]}
                    </span>
                  )}
                  {v.recomendada && <RecomendadaBadge />}
                  {diasDaOpcao(v) && (
                    <span className="block text-[11px] text-muted mt-0.5">No cardápio: {diasDaOpcao(v)}</span>
                  )}
                  {/* Marcador curto: quem repete o estado por extenso é o
                      botão de ação lá dentro, e duas frases iguais no mesmo
                      card só fazem a pessoa ler duas vezes. */}
                  {isChosen && <span className="ml-2 text-nude">✓ hoje</span>}
                </button>

                {isExpanded && (
                  <div className="px-3 pb-3">
                    {/* A porção pesada ao lado de cada alimento: é aqui que ela
                        monta o prato ou o pote, e metade dos alimentos não diz
                        a grama no próprio nome. */}
                    <ul className="space-y-1 text-sm text-nude-warm mb-3">
                      {agruparPratoEPanela(foods).map((e) => {
                        if (e.tipo === "titulo") return <li key={`t-${e.texto}`} className="text-muted text-[11px] uppercase tracking-wider pt-1">{e.texto}</li>;
                        const { food: f, j } = e;
                        return (
                        <li key={j}>
                          <div className="flex justify-between gap-2">
                            <span>• {f.name}</span>
                            <span className="text-nude text-xs whitespace-nowrap">{f.qtyG} g</span>
                          </div>
                          {f.troca && (
                            <button
                              type="button"
                              onClick={() => setTrocando(trocando?.vid === v.id && trocando.j === j ? null : { vid: v.id, j })}
                              aria-expanded={trocando?.vid === v.id && trocando.j === j}
                              aria-controls={`troca-${v.id}-${j}`}
                              aria-label={`Trocar ${f.name}`}
                              className="ml-3 py-1 text-nude text-xs underline"
                            >
                              Trocar
                            </button>
                          )}
                          {f.troca && trocando?.vid === v.id && trocando.j === j && (
                            <>
                            {!isChosen && (
                              <p className="mt-1 ml-3 text-muted text-xs">Trocar também escolhe esta opção</p>
                            )}
                            <ul id={`troca-${v.id}-${j}`} aria-label="Opções de troca" className="mt-1 ml-3 space-y-1 border-l border-bg-border pl-3">
                              {opcoesDaLinha(f, LISTAS_DE_TROCA, naLista).map((item) => {
                                const atual = f.name.startsWith(`${item.nome} (`);
                                const medida = medidaDaLinha(item, f.troca!.porcoes);
                                return (
                                  <li key={item.id}>
                                    <button
                                      type="button"
                                      disabled={atual}
                                      onClick={() => void trocar(v, j, item)}
                                      className={`w-full text-left text-xs py-1 ${atual ? "text-muted" : "text-nude-warm"}`}
                                    >
                                      <span>{item.nome}</span>{" "}
                                      <span className="text-nude whitespace-nowrap">
                                        {Math.round(item.gramas * f.troca!.porcoes)} {item.ingrediente.unit === "ml" ? "ml" : "g"}
                                      </span>
                                      {medida && <span className="text-muted"> · {medida}</span>}
                                      {item.maxPorSemana && <span className="text-muted"> · até {item.maxPorSemana}x por semana</span>}
                                      {atual && <span className="text-muted"> · atual</span>}
                                      {!atual && naLista.has(item.ingrediente.item) && (
                                        <span className="ml-1 text-[10px] uppercase tracking-wider text-nude border border-bg-border rounded px-1 py-0.5">
                                          na sua lista
                                        </span>
                                      )}
                                    </button>
                                  </li>
                                );
                              })}
                            </ul>
                            </>
                          )}
                        </li>
                        );
                      })}
                    </ul>

                    {recipeFoods.length > 0 && (
                      <>
                        <h3 className="text-muted text-xs uppercase tracking-wider mb-2">Modo de preparo</h3>
                        <ul className="space-y-3 mb-3">
                          {recipeFoods.map((f, j) => (
                            <li key={j}>
                              <p className="text-nude-warm text-sm font-medium">{f.name}</p>
                              <p className="text-muted text-xs mt-1 leading-relaxed">{f.preparation}</p>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => void confirmar(v, isChosen)}
                      className="text-nude text-xs underline"
                    >
                      {isChosen ? "✓ Escolhida hoje" : "Escolhi essa"}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
    </NaFrente>
  );
}
