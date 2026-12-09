import "./env.js"
import express from "express"
import { createServer } from "node:http"
import { fileURLToPath } from "node:url"
import { dirname, resolve } from "node:path"
import { configureApp } from "./application.js"
import { openDatabase } from "./db/database.js"

const isVercel = process.env.VERCEL === "1"
const databasePath = process.env.DATABASE_PATH || (isVercel ? "/tmp/agent-trio-planner.sqlite" : undefined)
const database = openDatabase(databasePath)
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..")
const app = express()
configureApp(app, database, isVercel ? {} : { webRoot: resolve(projectRoot, "dist") })

export default app

// Vercel imports the default Express app as a serverless function. The local
// development/production scripts still start the standalone HTTP server.
if (!isVercel) {
  const port = Number(process.env.PORT || 3003)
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
}
