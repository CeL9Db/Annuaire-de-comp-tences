import { fileURLToPath } from "node:url"
import express from "express"
import cookieParser from "cookie-parser"
import authRouter from "./routes/auth.ts"
import apiRouter from "./routes/api.ts"
import adminRouter from "./routes/admin.ts"
import { config } from "./config.ts"

const app = express()
app.use(express.json())
app.use(cookieParser())
// routers hold full paths, see shared/apiPaths.ts
app.use(authRouter)
app.use(apiRouter)
app.use(adminRouter)

if (process.env.NODE_ENV === "production") {
  const clientDist = fileURLToPath(new URL("../../client/dist/", import.meta.url))

  app.use(["/api", "/auth"], (_req, res) => {
    res.status(404).json({ error: "Route introuvable" })
  })

  app.use(express.static(clientDist))
  app.use("/assets", (_req, res) => res.sendStatus(404))
  app.get("/{*path}", (_req, res) => {
    res.sendFile("index.html", { root: clientDist })
  })

  // Hosted: the bot runs in this process, so site and bot share one write queue.
  // In dev it is started apart (npm run -w server bot). A bot failure must not stop the site.
  if (process.env.DISCORD_BOT_TOKEN) {
    import("./bot/index.ts").catch((err) =>
      console.error("Bot not started:", err),
    )
  } else {
    console.warn("Bot not started: DISCORD_BOT_TOKEN is missing")
  }
}

app.listen(config.port, () =>
  console.log(`API on http://localhost:${config.port}`),
)
