// scrypt fingerprints of passwords: "salt:hash"
import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { pathToFileURL } from "node:url";

const OPT = { N: 32768, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
export const hash = (pass, salt = randomBytes(16).toString("hex")) => salt + ":" + scryptSync(pass.normalize("NFKC"), salt, 32, OPT).toString("hex");
export function check(pass, kept) {
  const [salt] = String(kept).split(":"), a = Buffer.from(hash(pass, salt)), b = Buffer.from(String(kept));
  return a.length === b.length && timingSafeEqual(a, b);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(process.argv[2] ? hash(process.argv[2]) : 'npm run password -- "new password"');
