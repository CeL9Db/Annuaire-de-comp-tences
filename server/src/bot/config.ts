import { required } from "../config.ts"

export const botConfig = {
  token: required("DISCORD_BOT_TOKEN"),
  guildId: required("DISCORD_GUILD_ID"), // test server: guild commands update instantly
  prefix: required("BOT_PREFIX").toLowerCase(), // group trigram, mandatory
}

export const commandName = (name: string) => `${botConfig.prefix}-${name}`
