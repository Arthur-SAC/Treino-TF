// Gera os PNGs do app novo a partir da flor que ela escolheu (docs/logo/gemini/flor.jpeg).
// Uso: npm run icones:novo [-- <pasta de destino>]. Os PNGs ficam versionados: o build não roda
// este script (nem o CI). As cores vêm da marca do perfil: precisa de Node com remoção de tipos
// (>= 22.18) pra importar o .ts.
//
// 1. Cada pixel do JPEG é encaixado na cor do tema mais próxima (some o ruído e o fundo
//    levemente manchado do JPEG; sobram só vermelho, creme e verde).
// 2. Recorta justo na flor e centraliza num quadrado.
// 3. Reduz pro tamanho final com lanczos: a redução é que devolve a borda suave (antialias).
//    Ícone normal: flor em ~80% da tela. Adaptável (maskable): fundo creme cheio e flor em
//    ~70%, dentro do círculo seguro de 80%.
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { MARCA } from "../src/perfil/marca.ts";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const raiz = path.resolve(aqui, "../..");
const ORIGEM = path.join(raiz, "docs/logo/gemini/flor.jpeg");
// Padrão: a pasta de ícones do perfil. Outra pasta por argumento (pra conferir sem sobrescrever).
const DESTINO = process.argv[2] ? path.resolve(process.argv[2]) : path.join(raiz, "novo/src/perfil/publico/icons");

/** "#RRGGBB" → [r, g, b]. */
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// CREME é o mesmo objeto que o item do meio de CORES: o recorte compara por referência.
const CREME = rgb(MARCA.cores.creme); const CORES = [rgb(MARCA.cores.acao), CREME, rgb(MARCA.cores.concluido)];
const SAIDAS = [
  { arquivo: "icone-192.png", lado: 192, flor: 0.8 },
  { arquivo: "icone-512.png", lado: 512, flor: 0.8 },
  { arquivo: "icone-maskable-512.png", lado: 512, flor: 0.7 },
];

function maisProxima(r, g, b) {
  let melhor = CORES[0];
  let menor = Infinity;
  for (const c of CORES) {
    const d = (r - c[0]) ** 2 + (g - c[1]) ** 2 + (b - c[2]) ** 2;
    if (d < menor) [menor, melhor] = [d, c];
  }
  return melhor;
}

const { data, info } = await sharp(ORIGEM).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: L, height: A } = info;
const px = Buffer.alloc(L * A * 3);
let x0 = L, y0 = A, x1 = -1, y1 = -1;
for (let y = 0; y < A; y++) {
  for (let x = 0; x < L; x++) {
    const i = (y * L + x) * 3;
    const c = maisProxima(data[i], data[i + 1], data[i + 2]);
    px[i] = c[0];
    px[i + 1] = c[1];
    px[i + 2] = c[2];
    if (c !== CREME) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
  }
}
if (x1 < 0) throw new Error("Não achei a flor na imagem.");

// Quadrado justo em volta da flor, centralizado.
const lado = Math.max(x1 - x0 + 1, y1 - y0 + 1);
const cx = (x0 + x1 + 1) / 2;
const cy = (y0 + y1 + 1) / 2;
const esq = Math.round(cx - lado / 2);
const topo = Math.round(cy - lado / 2);
const fundo = { r: CREME[0], g: CREME[1], b: CREME[2] };
// O sharp faz extract antes de extend no mesmo pipeline; por isso são dois passos.
const comMargem = await sharp(px, { raw: { width: L, height: A, channels: 3 } })
  .extend({ top: lado, bottom: lado, left: lado, right: lado, background: fundo })
  .png()
  .toBuffer();
const recorte = await sharp(comMargem)
  .extract({ left: esq + lado, top: topo + lado, width: lado, height: lado })
  .png()
  .toBuffer();

for (const s of SAIDAS) {
  const flor = Math.round(s.lado * s.flor);
  const antes = Math.floor((s.lado - flor) / 2);
  const depois = s.lado - flor - antes;
  await sharp(recorte)
    .resize(flor, flor, { kernel: "lanczos3" })
    .extend({ top: antes, bottom: depois, left: antes, right: depois, background: fundo })
    .png({ compressionLevel: 9 })
    .toFile(path.join(DESTINO, s.arquivo));
  console.log(`${s.arquivo}: ${s.lado}×${s.lado}, flor em ${flor} px`);
}
