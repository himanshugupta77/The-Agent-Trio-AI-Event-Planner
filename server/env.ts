import { config } from "dotenv"
import { dirname, resolve } from "node:path"
import { fileURLToPath } from "node:url"

// Resolve from the project root so this works with both server/*.ts in dev and
// server-dist/*.js in production. Secrets stay in the backend folder.
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
config({ path: resolve(projectRoot, "server", ".env"), override: true })
