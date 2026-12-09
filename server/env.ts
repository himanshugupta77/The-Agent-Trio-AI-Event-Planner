import { config } from "dotenv"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

if (process.env.VERCEL !== "1") {
  // Resolve from the project root so local scripts can run from source or
  // server-dist. Vercel secrets come from its environment settings, not files.
  const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
  config({ path: resolve(projectRoot, "server", ".env"), override: true })
}
