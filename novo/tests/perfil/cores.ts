// Régua de cor do perfil dela: rosa nunca (marca, pinos do mural).

/** Rosa: matiz rosa/magenta com cor de verdade (saturação > 0,10), ou vermelho claro (P9). */
export function ehRosa(hex: string): boolean {
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  if (!m) throw new Error(`cor inválida: ${hex}`);
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  if (s <= 0.1) return false;
  if (h >= 290 && h <= 345) return l > 0.3;
  if (h > 345 || h <= 15) return l >= 0.7;
  return false;
}
