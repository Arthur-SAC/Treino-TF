// AES-GCM com chave derivada por PBKDF2 (SHA-256, 250 000 iterações).
// Saída: base64( salt(16) || iv(12) || cifra ). Copiado e adaptado de src/lib/backup.ts.

const ITERACOES = 250_000;
const SALT = 16;
const IV = 12;
/** Pedaço da conversão pra base64: byte a byte ocupa ~1 GB com 30 MB de fotos; tudo de uma vez estoura a pilha. */
const PEDACO = 0x8000;

export function bytesParaBase64(bytes: Uint8Array): string {
  const partes: string[] = [];
  for (let i = 0; i < bytes.length; i += PEDACO) partes.push(String.fromCharCode(...bytes.subarray(i, i + PEDACO)));
  return btoa(partes.join(""));
}

/** Lança se o texto não é base64. */
export function base64ParaBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function derivarChave(senha: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  if (!senha) throw new Error("Senha vazia.");
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(senha.normalize("NFC")), { name: "PBKDF2" }, false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: ITERACOES, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function cifrar(texto: string, senha: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT));
  const iv = crypto.getRandomValues(new Uint8Array(IV));
  const chave = await derivarChave(senha, salt);
  const cifra = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, chave, new TextEncoder().encode(texto)));
  const tudo = new Uint8Array(SALT + IV + cifra.length);
  tudo.set(salt, 0);
  tudo.set(iv, SALT);
  tudo.set(cifra, SALT + IV);
  return bytesParaBase64(tudo);
}

/** Lança com senha errada, senha vazia, texto que não é base64 ou cifra danificada (o GCM confere a integridade). */
export async function decifrar(base64: string, senha: string): Promise<string> {
  const tudo = base64ParaBytes(base64);
  if (tudo.length < SALT + IV + 16) throw new Error("Cifra curta demais.");
  const chave = await derivarChave(senha, tudo.slice(0, SALT));
  const texto = await crypto.subtle.decrypt({ name: "AES-GCM", iv: tudo.slice(SALT, SALT + IV) }, chave, tudo.slice(SALT + IV));
  return new TextDecoder().decode(texto);
}
