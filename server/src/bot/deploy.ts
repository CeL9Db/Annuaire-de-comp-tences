import { REST, Routes } from "discord.js"
import { botConfig } from "./config.ts"
import { config } from "../config.ts"
import { commands } from "./commands.ts"

const rest = new REST().setToken(botConfig.token)
await rest.put(
  Routes.applicationGuildCommands(config.discordClientId, botConfig.guildId),
  { body: commands.map((c) => c.toJSON()) },
)
console.log(`Registered: ${commands.map((c) => "/" + c.name).join(", ")}`)
