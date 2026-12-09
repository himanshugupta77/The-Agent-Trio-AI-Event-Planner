import express, { type ErrorRequestHandler, type Express, type NextFunction, type Request, type Response } from "express"
import { rateLimit } from "express-rate-limit"
import {
  contentSecurityPolicy,
  crossOriginOpenerPolicy,
  crossOriginResourcePolicy,
  originAgentCluster,
  referrerPolicy,
  strictTransportSecurity,
  xContentTypeOptions,
  xDnsPrefetchControl,
  xDownloadOptions,
  xFrameOptions,
  xPermittedCrossDomainPolicies,
  xPoweredBy,
  xXssProtection,
} from "helmet"
import { resolve } from "node:path"
import { createPlansRouter } from "./routes/plans.js"
import { hasAiCredentials } from "./provider.js"
import { HttpError } from "./errors.js"
import type { PlanRepository } from "./db/repository.js"

export type AppOptions = { webRoot?: string }

export function configureApp(app: Express, db: PlanRepository, options: AppOptions = {}): void {
  const allowedOrigins = new Set((process.env.CORS_ORIGIN || "http://localhost:5175,http://127.0.0.1:5175")
    .split(",").map((origin) => origin.trim()).filter(Boolean))

  app.disable("x-powered-by")
  if (process.env.VERCEL === "1") app.set("trust proxy", 1)
  app.use(
    contentSecurityPolicy({
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        fontSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"],
      },
    }),
    crossOriginOpenerPolicy(),
    crossOriginResourcePolicy(),
    originAgentCluster(),
    referrerPolicy(),
    strictTransportSecurity(),
    xContentTypeOptions(),
    xDnsPrefetchControl(),
    xDownloadOptions(),
    xFrameOptions(),
    xPermittedCrossDomainPolicies(),
    xPoweredBy(),
    xXssProtection(),
  )

  app.use((request: Request, response: Response, next: NextFunction) => {
    const origin = request.get("origin")
    if (!origin) return next()
    if (!allowedOrigins.has(origin)) return response.status(403).json({ error: { code: "origin_not_allowed", message: "This origin is not allowed to access the planner API." } })
    response.setHeader("Access-Control-Allow-Origin", origin)
    response.setHeader("Vary", "Origin")
    response.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS")
    response.setHeader("Access-Control-Allow-Headers", "Content-Type,Accept")
    if (request.method === "OPTIONS") return response.status(204).end()
    next()
  })

  app.use(express.json({ limit: "32kb", type: "application/json" }))
  app.use(async (_request: Request, _response: Response, next: NextFunction) => {
    try {
      await db.initialize()
      next()
    } catch (error) {
      next(error)
    }
  })

  const generationLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (_request: Request, response: Response) => response.status(429).json({ error: { code: "rate_limited", message: "Planning requests are temporarily rate limited. Please wait a few minutes and retry." } }),
  })

  app.get("/api/health", (_request: Request, response: Response) => response.json({ ok: true, aiConfigured: hasAiCredentials(), database: "connected" }))
  app.use("/api/plans", createPlansRouter(db, generationLimiter))

  if (options.webRoot) {
    const webRoot = resolve(options.webRoot)
    app.use(express.static(webRoot, { index: false, maxAge: "1h" }))
    app.use((request: Request, response: Response, next: NextFunction) => {
      if (request.method === "GET" && request.accepts("html") && !request.path.startsWith("/api/")) {
        response.sendFile(resolve(webRoot, "index.html"))
        return
      }
      next()
    })
  }

  app.use((_request: Request, _response: Response, next: NextFunction) => next(new HttpError(404, "not_found", "The requested resource could not be found.")))

  const errors: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    if (response.headersSent) return
    if (error instanceof HttpError) {
      response.status(error.statusCode).json({ error: { code: error.code, message: error.message, ...(error.details ? { details: error.details } : {}) } })
      return
    }
    if (error && typeof error === "object" && "type" in error && error.type === "entity.parse.failed") {
      response.status(400).json({ error: { code: "invalid_json", message: "Request body must be valid JSON." } })
      return
    }
    const statusCode = error && typeof error === "object" && "statusCode" in error && typeof error.statusCode === "number" ? error.statusCode : 500
    const message = error instanceof Error && statusCode !== 500 ? error.message : "An unexpected server error occurred. Please try again."
    response.status(statusCode).json({ error: { code: statusCode === 500 ? "internal_error" : "request_error", message } })
  }
  app.use(errors)
}
