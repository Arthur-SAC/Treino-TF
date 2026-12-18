// Desenhos dos ícones de atributo: só o miolo do SVG 24×24 (o motor põe a tag <svg> com traço 2,
// ponta e junta redondas, sem preenchimento, cor herdada). Desenho neutro e literal da atividade;
// nenhum desenha corpo ou parte do corpo.
export const DESENHOS_ATRIBUTO: Readonly<Record<string, string>> = {
  "atributo:cintura": '<circle cx="9" cy="11" r="6"/><circle cx="9" cy="11" r="2"/><path d="M9 17h12v-3"/><path d="M15 17v-2"/>', // fita métrica
  "atributo:inferior": '<path d="M6 7v10M18 7v10M3 9.5v5M21 9.5v5M6 12h12"/>', // haltere
  "atributo:pele": '<path d="M12 3c3.5 4.5 6 8 6 11a6 6 0 0 1-12 0c0-3 2.5-6.5 6-11z"/>', // gota
  "atributo:superior": '<path d="M9 9.5V7a3 3 0 0 1 6 0v2.5"/><path d="M7.5 20a6.5 6.5 0 1 1 9 0z"/>', // kettlebell
  "atributo:mobilidade": '<path d="M12 12c-2-2.5-4-4-6.5-4a4 4 0 0 0 0 8c2.5 0 4.5-1.5 6.5-4zM12 12c2 2.5 4 4 6.5 4a4 4 0 0 0 0-8c-2.5 0-4.5 1.5-6.5 4z"/>', // faixa elástica em laço
  "atributo:gingado": '<path d="M9.5 3h5l4 17a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/><path d="M12 17l4-9"/><path d="M8 17h8"/>', // metrônomo
  "atributo:comida": '<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 7c0-1.5 1-2 1-3.5M14 7c0-1.5 1-2 1-3.5"/>', // tigela
  "atributo:sono": '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>', // lua
  "atributo:trabalho": '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/><path d="M3 13h18"/>', // pasta
  "atributo:pelos": '<rect x="8" y="9" width="8" height="12" rx="3"/><path d="M7 6h10"/><path d="M8 3v3M12 3v3M16 3v3"/><path d="M12 13v2"/>', // aparador
  "atributo:cabelo": '<rect x="3" y="6" width="18" height="5" rx="2"/><path d="M6 11v7M9 11v7M12 11v7M15 11v7M18 11v7"/>', // pente
  "atributo:estilo": '<path d="M10 6a2 2 0 1 1 3 1.7c-.6.4-1 .9-1 1.6V10"/><path d="M12 10l-8.5 7.3c-.7.6-.3 1.7.6 1.7h15.8c.9 0 1.3-1.1.6-1.7z"/>', // cabide
  "atributo:consultas": '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><rect x="9" y="3" width="6" height="3" rx="1"/><path d="M9 11h6M9 15h4"/>', // prancheta
  "atributo:caes":
    '<circle cx="6.5" cy="10" r="1.5"/><circle cx="10" cy="6" r="1.5"/><circle cx="14" cy="6" r="1.5"/><circle cx="17.5" cy="10" r="1.5"/>' +
    '<path d="M12 12c-2.5 0-5 3-5 5.5 0 1.5 1 2.5 2.5 2.5 1 0 1.5-.5 2.5-.5s1.5.5 2.5.5c1.5 0 2.5-1 2.5-2.5 0-2.5-2.5-5.5-5-5.5z"/>', // pata
  "atributo:leitura": '<path d="M12 6c-2-1.5-5-2-8-1.5V19c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.5V4.5c-3-.5-6 0-8 1.5z"/><path d="M12 6v14.5"/>', // livro
  "atributo:desenho": '<path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19z"/><path d="M14 7l3 3"/>', // lápis
  "atributo:rpg": '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>', // dado
  "atributo:conteudo": '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5v5l4.5-2.5z"/>', // vídeo
  "atributo:financas": '<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M21 11h-4a2 2 0 0 0 0 4h4"/><path d="M6 6l9-2.5 1.5 2.5"/>', // carteira
  "atributo:peito": '<rect x="3" y="12" width="10" height="3" rx="1.5"/><path d="M13.5 13l6-8"/><path d="M5 15v5M11 15v5M16 9.5l2 10.5"/>', // banco inclinado
  "atributo:danca": '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', // nota musical
  "atributo:voz": '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3M9 21h6"/>', // microfone
};
