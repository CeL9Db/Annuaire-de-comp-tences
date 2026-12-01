import { required } from "../config.ts"

export const botConfig = {
  token: required("DISCORD_BOT_TOKEN"),
  guildId: required("DISCORD_GUILD_ID"), // test server: guild commands update instantly
  prefix: (process.env.BOT_PREFIX ?? "").toLowerCase(),
}

export const commandName = (name: string) =>
  botConfig.prefix ? `${botConfig.prefix}-${name}` : name
