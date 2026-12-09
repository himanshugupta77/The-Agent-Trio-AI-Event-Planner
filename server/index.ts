import "./env.js"
import { createServer } from "node:http"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"
import { createApp } from "./app.js"
import { openDatabase } from "./db/database.js"

const port = Number(process.env.PORT || 3003)
const database = openDatabase()
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const app = createApp(database, { webRoot: resolve(projectRoot, "dist") })
const server = createServer(app)
server.requestTimeout = 5 * 60 * 1000
server.headersTimeout = 5 * 60 * 1000 + 5_000
server.listen(port, () => console.log(`The Agent Trio API is listening on http://localhost:${port}`))

function close(): void {
  server.close(() => {
    database.close()
    process.exit(0)
  })
}
process.on("SIGINT", close)
process.on("SIGTERM", close)
