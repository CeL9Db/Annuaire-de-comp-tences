import {
  Client,
  Events,
  GatewayIntentBits,
  MessageFlags,
  type AutocompleteInteraction,
  type ChatInputCommandInteraction,
} from "discord.js"
import { botConfig } from "./config.ts"
import { SKILLS, SET } from "./commands.ts"
import { config } from "../config.ts"
import {
  getLoggedInUser,
  getStudent,
  listStudents,
  listTechnologies,
  listUsers,
  setSkill,
} from "../store/index.ts"

const siteUrl = new URL(config.discordRedirectUri).origin

const client = new Client({ intents: [GatewayIntentBits.Guilds] })

client.once(Events.ClientReady, (c) =>
  console.log(`Bot logged in as ${c.user.tag}`),
)

// without a listener, a connection error would stop the whole process
client.on(Events.Error, (err) => console.error("Bot error:", err))

client.on(Events.InteractionCreate, async (interaction) => {
  try {
    if (interaction.isAutocomplete()) await autocomplete(interaction)
    else if (interaction.isChatInputCommand()) {
      if (interaction.commandName === SKILLS) await skills(interaction)
      if (interaction.commandName === SET) await set(interaction)
    }
  } catch (err) {
    console.error(err)
    if (interaction.isRepliable() && !interaction.replied) {
      const content = "Erreur interne, réessayez plus tard."
      const reply = interaction.deferred
        ? interaction.editReply(content)
        : interaction.reply({ content, flags: MessageFlags.Ephemeral })
      await reply.catch(console.error) // e.g. the interaction has expired
    }
  }
})

// Suggests students registered on the site, or technologies; the value sent back is the id.
async function autocomplete(interaction: AutocompleteInteraction) {
  const focused = interaction.options.getFocused(true)
  const choices =
    focused.name === "student"
      ? (await listUsers()).map((u) => ({ name: u.nickname, value: u.id }))
      : (await listTechnologies()).map((t) => ({
          name: t.name,
          value: String(t.id),
        }))
  const typed = focused.value.toLowerCase()
  await interaction.respond(
    choices.filter((c) => c.name.toLowerCase().includes(typed)).slice(0, 25), // Discord limit
  )
}

async function findTechnology(value: string) {
  const techs = await listTechnologies()
  return techs.find(
    (t) =>
      String(t.id) === value || t.name.toLowerCase() === value.toLowerCase(),
  )
}

async function skills(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply() // sheet reads can exceed Discord's 3 s limit

  if (interaction.options.getSubcommand() === "student") {
    const student = await getStudent(
      interaction.options.getString("student", true),
    )
    if (!student) {
      await interaction.editReply("Étudiant inconnu.")
      return
    }
    const updated = student.last_update
      ? ` (mis à jour le ${new Date(student.last_update).toLocaleDateString("fr-FR")})`
      : ""
    const lines = student.skills.map((s) => `• ${s.name} : ${s.level}/5`)
    await interaction.editReply(
      `**${student.nickname}**${updated}\n${lines.join("\n") || "Aucune compétence."}`,
    )
    return
  }

  const tech = await findTechnology(
    interaction.options.getString("technology", true),
  )
  if (!tech) {
    await interaction.editReply("Technologie inconnue.")
    return
  }
  const minLevel = interaction.options.getInteger("min_level") ?? 1
  const lines: string[] = []
  for (const student of await listStudents()) {
    const skill = student.skills.find((s) => s.id_technologie === tech.id)
    if (skill && skill.level >= minLevel) {
      lines.push(`• ${student.nickname} : ${skill.level}/5`)
    }
  }
  await interaction.editReply(
    `**${tech.name}** (niveau ≥ ${minLevel})\n${lines.join("\n") || "Personne."}`,
  )
}

async function set(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral })

  const user = await getLoggedInUser(interaction.user.id)
  if (!user) {
    await interaction.editReply(
      `Session absente ou expirée : connectez-vous sur ${siteUrl} puis réessayez.`,
    )
    return
  }

  const tech = await findTechnology(
    interaction.options.getString("technology", true),
  )
  if (!tech) {
    await interaction.editReply("Technologie inconnue.")
    return
  }
  const level = interaction.options.getInteger("level", true)
  await setSkill(user.id, tech.id, level)
  await interaction.editReply(`${tech.name} : niveau ${level}/5 enregistré.`)
}

await client.login(botConfig.token)
