import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import App from "./App";
import { isNativo } from "./lib/plataforma";
import { iniciarAtualizacao } from "./lib/atualizacao";
import { Today } from "./pages/Today";
import { RoutineTimes } from "./pages/RoutineTimes";
import { WorkoutHome } from "./pages/workout/WorkoutHome";
import { WeeklyPlan } from "./pages/workout/WeeklyPlan";
import { Cycles } from "./pages/workout/Cycles";
import { ExerciseLibrary } from "./pages/workout/ExerciseLibrary";
import { ExerciseDetail } from "./pages/workout/ExerciseDetail";
import { SessionDetail } from "./pages/workout/SessionDetail";
import { ProgressionHistory } from "./pages/workout/ProgressionHistory";
import { MovementHome } from "./pages/workout/MovementHome";
import { Horizontes } from "./pages/workout/Horizontes";
import { SequenceDetail } from "./pages/workout/SequenceDetail";
import { PracticeHistory } from "./pages/workout/PracticeHistory";
import { BodyHome } from "./pages/body/BodyHome";
import { Measurements } from "./pages/body/Measurements";
import { EstiloHome } from "./pages/EstiloHome";
import { Photos } from "./pages/body/Photos";
import { Comparison } from "./pages/body/Comparison";
import { Onboarding } from "./pages/body/Onboarding";
import { Silhouette } from "./pages/body/Silhouette";
import { BeautyHome } from "./pages/beauty/BeautyHome";
import { PaletteView } from "./pages/beauty/style/PaletteView";
import { GarmentsView } from "./pages/beauty/style/GarmentsView";
import { GarmentDetail } from "./pages/beauty/style/GarmentDetail";
import { LooksView } from "./pages/beauty/style/LooksView";
import { LookNew } from "./pages/beauty/style/LookNew";
import { WishlistView } from "./pages/beauty/style/WishlistView";
import { IntimateView } from "./pages/beauty/style/IntimateView";
import { HomeModeView } from "./pages/beauty/style/HomeModeView";
import { CombosView } from "./pages/beauty/style/CombosView";
import { ComboNew } from "./pages/beauty/style/ComboNew";
import { ComboDetail } from "./pages/beauty/style/ComboDetail";
import { DiscreetView } from "./pages/beauty/style/DiscreetView";
import { SkincareHome } from "./pages/beauty/SkincareHome";
import { SkincareNew } from "./pages/beauty/SkincareNew";
import { SkincareDetail } from "./pages/beauty/SkincareDetail";
import { SkincarePlay } from "./pages/beauty/SkincarePlay";
import { HaircareHome } from "./pages/beauty/HaircareHome";
import { NailsHome } from "./pages/beauty/NailsHome";
import { ClareamentoHome } from "./pages/beauty/ClareamentoHome";
import { ProductsHome } from "./pages/beauty/ProductsHome";
import { ProductNew } from "./pages/beauty/ProductNew";
import { DepilacaoHome } from "./pages/beauty/DepilacaoHome";
import { MakeupHome } from "./pages/beauty/makeup/MakeupHome";
import { MakeupDetail } from "./pages/beauty/makeup/MakeupDetail";
import { VoiceHome } from "./pages/beauty/voice/VoiceHome";
import { VoiceRecordings } from "./pages/beauty/voice/VoiceRecordings";
import { VoiceDetail } from "./pages/beauty/voice/VoiceDetail";
import { MilestonesView } from "./pages/path/MilestonesView";
import { MilestoneNew } from "./pages/path/MilestoneNew";
import { EvolucaoView } from "./pages/path/EvolucaoView";
import { MealPlanView } from "./pages/path/MealPlanView";
import { MealPlanEdit } from "./pages/path/MealPlanEdit";
import { ShoppingList } from "./pages/path/ShoppingList";
import { MarmitaDomingo } from "./pages/path/MarmitaDomingo";
import { ListasDeTroca } from "./pages/path/ListasDeTroca";
import { MealsToday } from "./pages/path/MealsToday";
import { DiaryView } from "./pages/path/DiaryView";
import { LegalResources } from "./pages/path/LegalResources";
import { FertilityTRH } from "./pages/path/FertilityTRH";
import { Support } from "./pages/path/Support";
import { Vitalidade } from "./pages/path/Vitalidade";
import { Settings } from "./pages/Settings";
import { ProgressoHome } from "./pages/ProgressoHome";
import { Conquistas } from "./pages/Conquistas";
import { GuiaHome } from "./pages/GuiaHome";
import { seedDatabase } from "./lib/seed";
import { seedBeauty } from "./lib/beauty-seed";
import { seedStyle } from "./lib/style-seed";
import { seedPath } from "./lib/path-seed";
import { seedMovement } from "./lib/movement-seed";
import { seedMakeup } from "./lib/makeup-seed";
import { seedVoice } from "./lib/voice-seed";
import "./index.css";

const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <App />,
      children: [
        { index: true, element: <Today /> },
        { path: "hoje/horarios", element: <RoutineTimes /> },
        { path: "progresso", element: <ProgressoHome /> },
        { path: "progresso/conquistas", element: <Conquistas /> },
        { path: "guia", element: <GuiaHome /> },
        { path: "trilha/alimentacao/listas-de-troca", element: <ListasDeTroca /> },
        { path: "treino", element: <WorkoutHome /> },
        { path: "treino/plano", element: <WeeklyPlan /> },
        { path: "treino/ciclos", element: <Cycles /> },
        { path: "treino/biblioteca", element: <ExerciseLibrary /> },
        { path: "treino/exercicio/:id", element: <ExerciseDetail /> },
        { path: "treino/sessao/:templateId", element: <SessionDetail /> },
        { path: "treino/progressao", element: <ProgressionHistory /> },
        { path: "treino/horizontes", element: <Horizontes /> },
        { path: "treino/movimento", element: <MovementHome /> },
        { path: "treino/movimento/historico", element: <PracticeHistory /> },
        { path: "treino/movimento/:id", element: <SequenceDetail /> },
        { path: "estilo", element: <EstiloHome /> },
        { path: "corpo", element: <BodyHome /> },
        { path: "corpo/silhueta", element: <Silhouette /> },
        { path: "corpo/medidas", element: <Measurements /> },
        { path: "corpo/fotos", element: <Photos /> },
        { path: "corpo/comparacao", element: <Comparison /> },
        { path: "corpo/onboarding", element: <Onboarding /> },
        { path: "beleza", element: <BeautyHome /> },
        { path: "beleza/pele-cabelo", element: <BeautyHome /> },
        { path: "beleza/pele-cabelo/skincare", element: <SkincareHome /> },
        { path: "beleza/pele-cabelo/skincare/nova", element: <SkincareNew /> },
        { path: "beleza/pele-cabelo/skincare/:id", element: <SkincareDetail /> },
        { path: "beleza/pele-cabelo/skincare/:id/tocar", element: <SkincarePlay /> },
        { path: "beleza/pele-cabelo/haircare", element: <HaircareHome /> },
        { path: "beleza/pele-cabelo/unhas", element: <NailsHome /> },
        { path: "beleza/pele-cabelo/clareamento", element: <ClareamentoHome /> },
        { path: "beleza/pele-cabelo/produtos", element: <ProductsHome /> },
        { path: "beleza/pele-cabelo/produtos/novo", element: <ProductNew /> },
        { path: "beleza/depilacao", element: <DepilacaoHome /> },
        { path: "beleza/estilo", element: <PaletteView /> },
        { path: "beleza/estilo/pecas", element: <GarmentsView /> },
        { path: "beleza/estilo/pecas/:id", element: <GarmentDetail /> },
        { path: "beleza/estilo/combinacoes", element: <CombosView /> },
        { path: "beleza/estilo/combinacoes/novo", element: <ComboNew /> },
        { path: "beleza/estilo/combinacoes/:id", element: <ComboDetail /> },
        { path: "beleza/estilo/looks", element: <LooksView /> },
        { path: "beleza/estilo/looks/novo", element: <LookNew /> },
        { path: "beleza/estilo/wishlist", element: <WishlistView /> },
        { path: "beleza/estilo/intimo", element: <IntimateView /> },
        { path: "beleza/estilo/publico", element: <DiscreetView /> },
        { path: "beleza/estilo/casa", element: <HomeModeView /> },
        // Rota antiga mantida: quem tiver o app aberto num link salvo continua
        // chegando na tela certa em vez de num 404.
        { path: "beleza/estilo/discreto", element: <DiscreetView /> },
        { path: "beleza/maquiagem", element: <MakeupHome /> },
        { path: "beleza/maquiagem/:id", element: <MakeupDetail /> },
        { path: "beleza/voz", element: <VoiceHome /> },
        { path: "beleza/voz/gravacoes", element: <VoiceRecordings /> },
        { path: "beleza/voz/:id", element: <VoiceDetail /> },
        { path: "trilha", element: <MilestonesView /> },
        { path: "trilha/evolucao", element: <EvolucaoView /> },
        { path: "trilha/marcos/novo", element: <MilestoneNew /> },
        { path: "trilha/alimentacao", element: <MealPlanView /> },
        { path: "trilha/alimentacao/editar", element: <MealPlanEdit /> },
        { path: "trilha/alimentacao/lista-compras", element: <ShoppingList /> },
        { path: "trilha/alimentacao/domingo", element: <MarmitaDomingo /> },
        { path: "refeicoes-hoje", element: <MealsToday /> },
        { path: "trilha/diario", element: <DiaryView /> },
        { path: "trilha/fertilidade", element: <FertilityTRH /> },
        { path: "trilha/apoio", element: <Support /> },
        // Rota canônica: a Vitalidade virou aba própria e não é mais uma
        // página dentro da Trilha. O caminho antigo fica de pé porque pode
        // estar salvo — link que vira 404 é conteúdo que deixou de chegar.
        { path: "vitalidade", element: <Vitalidade /> },
        { path: "trilha/vitalidade", element: <Vitalidade /> },
        { path: "trilha/direitos", element: <LegalResources /> },
        { path: "configuracoes", element: <Settings /> },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, "") || "/" },
);

// Antes dos seeds: o updater desfaz o pacote novo se o app não avisar que
// abriu em ~10 s, e um seed pesado não pode contar como "abriu quebrado".
if (isNativo()) iniciarAtualizacao();

Promise.all([seedDatabase(), seedBeauty(), seedStyle(), seedPath(), seedMovement(), seedMakeup(), seedVoice()]).then(() => {
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <RouterProvider router={router} />
    </React.StrictMode>
  );
});
