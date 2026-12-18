import { PERFIL } from "@perfil";
import type { Perfil } from "./perfil";
import { duplicados } from "./ids";
import type { Academia, Catalogo, Criterio, Id, RegraCalculada } from "./tipos";
import { validarLista } from "./validar-lista";

/** O que o validador do catálogo lê do perfil; o padrão é o perfil em uso. */
export type RegrasDoCatalogo = Pick<Perfil, "academias" | "grupos" | "expoe" | "contrariaObjetivo" | "atributoComida">;

const DIAS_VALIDOS = [0, 1, 2, 3, 4, 5, 6];
// O <Desenho> injeta o SVG na página: nada que execute.
const CODIGO_NO_DESENHO = /<script|[\s/"']on\w+\s*=|javascript:/i;
const REPETE_PRESCRICAO = /\d+\s*(s[ée]ries?|reps?|repeti[çc][õo]es|x|×)/i;

function validarExercicios(c: Catalogo, regras: RegrasDoCatalogo, erros: string[]): void {
  const fases = new Set(c.fases.map((f) => f.id));
  const exercicios = new Map(c.exercicios.map((e) => [e.id, e]));

  for (const e of c.exercicios) {
    const ins = c.instrucoes[e.instrucao];
    if (!ins) erros.push(`Exercício "${e.id}": instrução "${e.instrucao}" não existe`);
    else {
      const id = e.instrucao;
      if (!ins.praQueServe?.trim()) erros.push(`Instrução "${id}": sem "pra que serve"`);
      if (!ins.quanto?.trim()) erros.push(`Instrução "${id}": sem "quanto"`);
      else if (REPETE_PRESCRICAO.test(ins.quanto)) erros.push(`Instrução "${id}": "quanto" repete séries ou repetições (isso mora no treino)`);
      if (!ins.comoSaberSeEstaCerto?.trim()) erros.push(`Instrução "${id}": sem "como saber se está certo"`);
      if (!ins.errosComuns || ins.errosComuns.length === 0) erros.push(`Instrução "${id}": sem erros comuns`);
      if (!ins.adaptar?.maisFacil?.trim()) erros.push(`Instrução "${id}": sem "mais fácil"`);
      if (!ins.adaptar?.maisDificil?.trim()) erros.push(`Instrução "${id}": sem "mais difícil"`);
      if (e.notaAcademia && Object.keys(e.notaAcademia).length > 0 && !ins.ajusteAparelho?.trim()) {
        erros.push(`Exercício "${e.id}": nota de academia sem "ajuste do aparelho" na instrução`);
      }
    }
    if (e.academias && e.academias.length === 0) erros.push(`Exercício "${e.id}": academias vazio (tire o campo pra valer em todas)`);
    if (regras.expoe(e.nome)) erros.push(`Exercício "${e.id}": nome visível expõe ("${e.nome}")`);
    if (!(regras.grupos as readonly string[]).includes(e.grupo)) erros.push(`Exercício "${e.id}": grupo "${e.grupo}" desconhecido`);
    for (const porque of regras.contrariaObjetivo(e)) erros.push(`Exercício "${e.id}": contraria o objetivo (${porque})`);
  }

  const noAcademia = (id: Id, a: Academia) => {
    const e = exercicios.get(id);
    return !!e && (!e.academias || e.academias.includes(a));
  };

  for (const t of c.treinos) {
    if (!fases.has(t.fase)) erros.push(`Treino "${t.id}": fase "${t.fase}" não existe`);
    if (!Number.isInteger(t.diaSemana) || !DIAS_VALIDOS.includes(t.diaSemana)) erros.push(`Treino "${t.id}": dia ${t.diaSemana} inválido`);
    if (regras.expoe(t.nome)) erros.push(`Treino "${t.id}": nome visível expõe ("${t.nome}")`);
    if (t.exercicios.length === 0) erros.push(`Treino "${t.id}": sem exercícios`);

    // Preferidas e alternativas contam juntas: um exercício só aparece em uma prescrição do treino.
    const vistos = new Set<Id>();
    const repetidos = new Set<Id>();
    for (const p of t.exercicios) {
      const proprios = new Set<Id>([p.exercicio]);
      // Dentro da prescrição, alternativa igual à preferida ou a outra alternativa vira "alternativa … repetida"
      // e não entra na checagem entre prescrições (B26).
      for (const a of p.alternativas ?? []) {
        if (proprios.has(a)) erros.push(`Treino "${t.id}": alternativa "${a}" de "${p.exercicio}" repetida`);
        proprios.add(a);
      }
      for (const id of proprios) (vistos.has(id) ? repetidos : vistos).add(id);
    }
    for (const id of repetidos) erros.push(`Treino "${t.id}": "${id}" repetido`);

    for (const p of t.exercicios) {
      const pref = exercicios.get(p.exercicio);
      if (!pref) erros.push(`Treino "${t.id}": exercício "${p.exercicio}" não existe`);
      if (p.repsMin < 1) erros.push(`Treino "${t.id}": "${p.exercicio}" com repsMin ${p.repsMin} (mínimo 1)`);
      else if (p.repsMin > p.repsMax) erros.push(`Treino "${t.id}": "${p.exercicio}" com repsMin ${p.repsMin} maior que repsMax ${p.repsMax}`);
      if (p.series < 1) erros.push(`Treino "${t.id}": "${p.exercicio}" com ${p.series} séries (mínimo 1)`);
      else if (!Number.isInteger(p.series)) erros.push(`Treino "${t.id}": "${p.exercicio}" com ${p.series} séries (precisa ser inteiro)`);

      const alternativas = p.alternativas ?? [];
      if (alternativas.length === 0) erros.push(`Treino "${t.id}": "${p.exercicio}" sem alternativa (todo exercício precisa de ao menos uma)`);
      for (const a of new Set(alternativas)) {
        const alt = exercicios.get(a);
        if (!alt) erros.push(`Treino "${t.id}": alternativa "${a}" de "${p.exercicio}" não existe`);
        else if (pref && alt.grupo !== pref.grupo) erros.push(`Treino "${t.id}": alternativa "${a}" de "${p.exercicio}" é de outro grupo`);
      }
      if (alternativas.length > 0) {
        for (const ac of regras.academias.ids) {
          const opcoes = new Set([p.exercicio, ...alternativas].filter((id) => noAcademia(id, ac)));
          if (opcoes.size === 0) erros.push(`Treino "${t.id}": "${p.exercicio}" sem opção na ${ac}`);
          else if (opcoes.size === 1) erros.push(`Treino "${t.id}": "${p.exercicio}" sem alternativa na ${ac}`);
        }
      }
    }
  }

  const porDia = new Map<string, string>();
  for (const t of c.treinos) {
    const chave = `${t.fase}|${t.diaSemana}`;
    const outro = porDia.get(chave);
    if (outro) erros.push(`Treinos "${outro}" e "${t.id}" no mesmo dia da fase "${t.fase}"`);
    else porDia.set(chave, t.id);
  }
}

function validarMedidas(c: Catalogo, regras: RegrasDoCatalogo, erros: string[]): void {
  for (const m of c.medidas) {
    if (!c.instrucoes[m.instrucao]) erros.push(`Medida "${m.id}": instrução "${m.instrucao}" não existe`);
    if (!m.figura?.trim()) erros.push(`Medida "${m.id}": sem desenho`);
    else if (CODIGO_NO_DESENHO.test(m.figura)) erros.push(`Medida "${m.id}": desenho com código`);
    if (regras.expoe(m.nome)) erros.push(`Medida "${m.id}": nome visível expõe ("${m.nome}")`);
  }
}

/** Valida uma regra (recursivo em "qualquer"). */
function validarRegra(r: RegraCalculada, critId: Id, c: Catalogo, erros: string[]): void {
  switch (r.tipo) {
    case "dias-feitos": {
      if (!(r.dias >= 1) || !(r.janelaDias >= 1)) {
        erros.push(`Critério "${critId}": dias-feitos precisa de dias ≥ 1 e janela ≥ 1`);
        break;
      }
      const item = c.itens.find((i) => i.id === r.item);
      if (!item) {
        erros.push(`Critério "${critId}": item "${r.item}" não existe`);
        break;
      }
      const diasSemana = new Set(item.dias.filter((d) => DIAS_VALIDOS.includes(d))).size;
      const cabem = Math.floor((r.janelaDias * diasSemana) / 7);
      if (r.dias > cabem) {
        erros.push(`Critério "${critId}": ${r.dias} dias não cabem em ${r.janelaDias} (item só em ${diasSemana} dias da semana)`);
      }
      break;
    }
    case "qualquer":
      if (r.regras.length < 2) erros.push(`Critério "${critId}": "qualquer" precisa de ao menos 2 regras`);
      for (const sub of r.regras) validarRegra(sub, critId, c, erros);
      break;
    case "treinos-semana":
      if (!(r.minimo >= 1) || !(r.semanasSeguidas >= 1)) {
        erros.push(`Critério "${critId}": treinos-semana precisa de mínimo ≥ 1 e semanas ≥ 1`);
      }
      break;
    case "carga-relativa":
      // fator 0 cumpriria sozinho, como dias-feitos e treinos-semana
      if (!(r.fatorPeso > 0) || !(r.reps >= 1)) erros.push(`Critério "${critId}": carga-relativa precisa de fator > 0 e reps ≥ 1`);
      if (!c.exercicios.some((e) => e.id === r.exercicio)) erros.push(`Critério "${critId}": exercício "${r.exercicio}" não existe`);
      break;
    default:
      break;
  }
}

function validarCriterio(k: Criterio, c: Catalogo, regras: RegrasDoCatalogo, erros: string[]): void {
  if (k.tipo === "calculado") {
    if (!k.regra) erros.push(`Critério "${k.id}": calculado sem regra`);
    else validarRegra(k.regra, k.id, c, erros);
  } else if (k.regra) {
    erros.push(`Critério "${k.id}": declarado não leva regra`);
  }
  if (regras.expoe(k.descricao)) erros.push(`Critério "${k.id}": descrição visível expõe ("${k.descricao}")`);
}

/** Devolve erros legíveis em pt-BR; lista vazia = catálogo ok. */
export function validarCatalogo(c: Catalogo, regras: RegrasDoCatalogo = PERFIL): string[] {
  const erros: string[] = [];
  const atributos = new Set(c.atributos.map((a) => a.id));
  const itens = new Set(c.itens.map((i) => i.id));
  const instrucoes = new Set(Object.keys(c.instrucoes));

  // Duplicado é por coleção: item e atributo podem dividir o mesmo id.
  const colecoes = [c.fases.map((f) => f.id), c.atributos.map((a) => a.id), c.itens.map((i) => i.id), c.exercicios.map((e) => e.id), c.treinos.map((t) => t.id), c.medidas.map((m) => m.id)];
  for (const ids of colecoes) for (const id of duplicados(ids)) erros.push(`Id duplicado: "${id}"`);

  const criterios: Criterio[] = [];

  c.fases.forEach((f, idx) => {
    for (const i of f.itens) if (!itens.has(i)) erros.push(`Fase "${f.id}": item "${i}" não existe`);
    for (const a of f.atributos) if (!atributos.has(a)) erros.push(`Fase "${f.id}": atributo "${a}" não existe`);
    for (const a of duplicados(f.atributos)) erros.push(`Fase "${f.id}": atributo "${a}" repetido`);
    if (regras.expoe(f.nome)) erros.push(`Fase "${f.id}": nome visível expõe ("${f.nome}")`);
    if (regras.expoe(f.descricao)) erros.push(`Fase "${f.id}": descrição visível expõe ("${f.descricao}")`);
    if (idx < c.fases.length - 1 && f.criteriosSaida.length === 0) erros.push(`Fase "${f.id}": sem critério de saída`);
    criterios.push(...f.criteriosSaida);
  });

  for (const a of c.atributos) {
    if (regras.expoe(a.nome)) erros.push(`Atributo "${a.id}": nome visível expõe ("${a.nome}")`);
    for (const n of a.niveis) {
      if (regras.expoe(n.nome)) erros.push(`Atributo "${a.id}": nome do nível ${n.numero} expõe ("${n.nome}")`);
    }
    if (a.niveis.length === 0) erros.push(`Atributo "${a.id}": nível 1 obrigatório`);
    else if (a.niveis.some((n, i) => n.numero !== i + 1)) erros.push(`Atributo "${a.id}": níveis devem ser 1, 2, 3…`);
    for (const n of a.niveis) {
      if (n.numero === 1 && n.criterios.length > 0) erros.push(`Atributo "${a.id}": nível 1 é a partida e não tem critério`);
      if (n.numero > 1 && n.criterios.length === 0) erros.push(`Atributo "${a.id}": nível ${n.numero} sem critério`);
      criterios.push(...n.criterios);
    }
    for (const g of a.guias ?? []) if (!instrucoes.has(g)) erros.push(`Atributo "${a.id}": guia "${g}" não existe`);
  }

  for (const i of c.itens) {
    if (!instrucoes.has(i.instrucao)) erros.push(`Item "${i.id}": instrução "${i.instrucao}" não existe`);
    if (!atributos.has(i.atributo)) erros.push(`Item "${i.id}": atributo "${i.atributo}" não existe`);
    for (const d of i.dias) {
      if (!Number.isInteger(d) || d < 0 || d > 6) erros.push(`Item "${i.id}": dia ${d} inválido`);
    }
    if (regras.expoe(i.nome)) erros.push(`Item "${i.id}": nome visível expõe ("${i.nome}")`);
    if (regras.expoe(i.resumo)) erros.push(`Item "${i.id}": resumo visível expõe ("${i.resumo}")`);
    const alvo = i.alvo;
    if (alvo?.tipo === "treino" && !c.treinos.some((t) => t.id === alvo.treino)) erros.push(`Item "${i.id}": treino "${alvo.treino}" não existe`);
    if (i.variante && (i.dias.length === 0 || !i.dias.every((d) => d === 0 || d === 6))) erros.push(`Item "${i.id}": variante só em sábado ou domingo`);
  }

  validarExercicios(c, regras, erros);
  validarMedidas(c, regras, erros);
  validarLista(c, regras, erros);

  for (const id of duplicados(criterios.map((k) => k.id))) erros.push(`Id de critério duplicado: "${id}"`);
  for (const k of criterios) validarCriterio(k, c, regras, erros);

  for (const [id, ins] of Object.entries(c.instrucoes)) {
    if (!ins.passos || ins.passos.length === 0) erros.push(`Instrução "${id}": sem passos`);
    else
      ins.passos.forEach((p, n) => {
        if (typeof p !== "string" || !p.trim()) erros.push(`Instrução "${id}": passo ${n + 1} vazio`);
      });
    if (!ins.praRenderMais?.trim()) erros.push(`Instrução "${id}": sem "pra render mais"`);
    for (const e of ins.esperas ?? []) {
      // passo é 0-based no dado; a mensagem fala em base 1, como "passo N vazio"
      if (!Number.isInteger(e.passo) || e.passo < 0 || e.passo >= (ins.passos?.length ?? 0)) {
        erros.push(`Instrução "${id}": espera no passo ${e.passo + 1} não existe`);
      }
      if (!Number.isInteger(e.segundos) || e.segundos < 5 || e.segundos > 3600) {
        erros.push(`Instrução "${id}": espera de ${e.segundos} s inválida (use 5 a 3600)`);
      }
    }
    if (ins.video && !ins.video.conferidoEm?.trim()) erros.push(`Instrução "${id}": vídeo sem data de conferência`);
  }

  return erros;
}

const DATA_ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** AAAA-MM-DD de um dia que existe no calendário (sem ler o relógio). */
function dataValida(data: string): boolean {
  const m = DATA_ISO.exec(data);
  if (!m) return false;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(a, mes - 1, d));
  return t.getUTCFullYear() === a && t.getUTCMonth() === mes - 1 && t.getUTCDate() === d;
}

/** As medidas do catálogo contra o vocabulário, e o que o dia de medir e o Progresso leem do perfil. */
function validarMedir(p: Perfil, erros: string[]): void {
  const { medidas, instrucoes } = p.catalogo;
  for (const id of p.medidas.ids) {
    const medida = medidas.find((m) => m.id === id);
    const unidade = p.medidas.unidade[id];
    if (!medida) erros.push(`Perfil: medida "${id}" não está no catálogo`);
    else if (medida.unidade !== unidade) erros.push(`Perfil: medida "${id}" em ${medida.unidade}, o vocabulário diz ${unidade}`);

    const [min, max] = p.medir.faixas[id] ?? [NaN, NaN];
    const partida = p.partida.medidas[id];
    if (!(min < max && min <= partida && partida <= max)) erros.push(`Perfil: medida "${id}" com faixa inválida`);
  }
  for (const m of medidas) if (!p.medidas.ids.includes(m.id)) erros.push(`Perfil: medida "${m.id}" fora do vocabulário`);

  for (const qual of ["fotos", "fita"] as const) {
    const { instrucao, figura } = p.medir[qual];
    if (!instrucoes[instrucao]) erros.push(`Perfil: instrução de medir "${instrucao}" não existe`);
    if (!figura.trim()) erros.push(`Perfil: medir ${qual} sem desenho`);
    else if (CODIGO_NO_DESENHO.test(figura)) erros.push(`Perfil: medir ${qual} com código no desenho`);
  }

  const { pesagem, completo } = p.medir.minutos;
  if (![pesagem, completo].every((n) => Number.isInteger(n) && n > 0)) erros.push("Perfil: minutos de medir precisam ser inteiros acima de 0");

  // A conta do ciclo supõe semanas inteiras.
  const { pesoDias, fitaEFotosDias } = p.metas.cadencia;
  if (pesoDias !== 7 || !(fitaEFotosDias > 0) || fitaEFotosDias % 7 !== 0) erros.push("Perfil: cadência inválida");

  const { destaque, razao, resumo } = p.progresso;
  for (const { rotulo } of [destaque, razao, ...resumo]) if (p.expoe(rotulo)) erros.push(`Perfil: rótulo do progresso expõe ("${rotulo}")`);
}

/** O catálogo do perfil validado com as regras do próprio perfil, mais a coerência do perfil. */
export function validarPerfil(p: Perfil): string[] {
  const erros = validarCatalogo(p.catalogo, p);
  const fases = new Set(p.catalogo.fases.map((f) => f.id));
  if (!fases.has(p.faseInicial)) erros.push(`Perfil: fase inicial "${p.faseInicial}" não existe`);
  if (!fases.has(p.faseDaGrande)) erros.push(`Perfil: fase da grande "${p.faseDaGrande}" não existe`);
  if (!p.catalogo.atributos.some((a) => a.id === p.atributoComida)) erros.push(`Perfil: atributo de comida "${p.atributoComida}" não existe`);
  if (!p.academias.ids.includes(p.academias.padrao)) erros.push(`Perfil: academia padrão "${p.academias.padrao}" fora da lista`);
  if (!dataValida(p.partida.data)) erros.push(`Perfil: data da partida inválida ("${p.partida.data}")`);
  if (p.grupos.length === 0) erros.push("Perfil: sem grupos");
  if (p.medidas.unidade[p.medidas.pesoCorporal] !== "kg") erros.push("Perfil: a medida de peso do corpo precisa ser em kg");
  if (!p.textos.chegouLa.trim()) erros.push("Perfil: texto da grande vazio");
  else if (p.expoe(p.textos.chegouLa)) erros.push(`Perfil: texto da grande expõe ("${p.textos.chegouLa}")`);
  if (!p.textos.verba.trim()) erros.push("Perfil: rótulo da verba vazio");
  else if (p.expoe(p.textos.verba)) erros.push(`Perfil: rótulo da verba expõe ("${p.textos.verba}")`);

  const periodos = p.periodos.ids as readonly string[];
  for (const id of p.periodos.ids) {
    if (!p.periodos.rotulos.util[id]?.trim()) erros.push(`Perfil: período "${id}" sem rótulo de dia útil`);
    if (!p.periodos.rotulos.fimDeSemana[id]?.trim()) erros.push(`Perfil: período "${id}" sem rótulo de fim de semana`);
  }
  if (!periodos.includes(p.periodos.noiteLivre)) erros.push(`Perfil: noite livre "${p.periodos.noiteLivre}" fora dos períodos`);
  for (const a of p.catalogo.atributos) {
    if (!p.icones[`atributo:${a.id}`]) erros.push(`Perfil: atributo "${a.id}" sem ícone`);
  }
  for (const i of p.catalogo.itens) {
    if (!periodos.includes(i.periodo)) erros.push(`Perfil: item "${i.id}" no período "${i.periodo}", fora da lista`);
  }
  validarMedir(p, erros);
  return erros;
}
