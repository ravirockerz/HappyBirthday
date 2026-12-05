import { createCipheriv, pbkdf2Sync, randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { extname, isAbsolute, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const INPUT = resolve(ROOT, "birthday-data.json");
const OUTPUT = resolve(ROOT, "birthday-data.enc");
const ITERATIONS = 310000;
const MIME_TYPES = {
  ".avif": "image/avif", ".gif": "image/gif", ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp"
};

function askPassword() {
  if (process.env.BIRTHDAY_PASSWORD) return Promise.resolve(process.env.BIRTHDAY_PASSWORD);
  const rl = createInterface({ input: stdin, output: stdout });
  return rl.question("Choose a strong birthday password (input is visible): ").finally(() => rl.close());
}

async function inlineLocalImages(data) {
  for (const moment of data.moments || []) {
    if (typeof moment.image !== "string" || /^(https?:|data:|blob:)/i.test(moment.image)) continue;
    const imagePath = isAbsolute(moment.image) ? moment.image : resolve(ROOT, moment.image);
    const bytes = await readFile(imagePath);
    const mime = MIME_TYPES[extname(imagePath).toLowerCase()];
    if (!mime) throw new Error(`Unsupported image type for ${moment.image}. Use PNG, JPEG, WebP, GIF, AVIF or SVG.`);
    moment.image = `data:${mime};base64,${bytes.toString("base64")}`;
  }
  return data;
}

const data = await inlineLocalImages(JSON.parse(await readFile(INPUT, "utf8")));
const password = await askPassword();
if (password.length < 12) {
  throw new Error("Use a password of at least 12 characters; a longer unique passphrase is better.");
}

const salt = randomBytes(16);
const iv = randomBytes(12);
const key = pbkdf2Sync(password, salt, ITERATIONS, 32, "sha256");
const cipher = createCipheriv("aes-256-gcm", key, iv);
const ciphertext = Buffer.concat([cipher.update(JSON.stringify(data), "utf8"), cipher.final(), cipher.getAuthTag()]);
const envelope = {
  version: 1,
  algorithm: "AES-256-GCM",
  kdf: "PBKDF2-SHA-256",
  iterations: ITERATIONS,
  salt: salt.toString("base64"),
  iv: iv.toString("base64"),
  ciphertext: ciphertext.toString("base64")
};
await writeFile(OUTPUT, `${JSON.stringify(envelope, null, 2)}\n`, { mode: 0o600 });
console.log(`Encrypted birthday data written to ${OUTPUT}`);
console.log("The ciphertext file is intended to be published; keep the password and birthday-data.json private.");
