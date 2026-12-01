import { SlashCommandBuilder } from "discord.js"
import { commandName } from "./config.ts"

export const SKILLS = commandName("skills")
export const SET = commandName("set")

export const commands = [
  new SlashCommandBuilder()
    .setName(SKILLS)
    .setDescription("Consulter les compétences")
    .addSubcommand((sub) =>
      sub
        .setName("student")
        .setDescription("Les compétences d'un étudiant")
        .addStringOption((o) =>
          o
            .setName("student")
            .setDescription("L'étudiant")
            .setRequired(true)
            .setAutocomplete(true),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName("tech")
        .setDescription("Les étudiants qui maîtrisent une technologie")
        .addStringOption((o) =>
          o
            .setName("technology")
            .setDescription("La technologie")
            .setRequired(true)
            .setAutocomplete(true),
        )
        .addIntegerOption((o) =>
          o
            .setName("min_level")
            .setDescription("Niveau minimal (1-5)")
            .setMinValue(1)
            .setMaxValue(5),
        ),
    ),
  new SlashCommandBuilder()
    .setName(SET)
    .setDescription("Définir son niveau dans une technologie")
    .addStringOption((o) =>
      o
        .setName("technology")
        .setDescription("La technologie")
        .setRequired(true)
        .setAutocomplete(true),
    )
    .addIntegerOption((o) =>
      o
        .setName("level")
        .setDescription("Niveau (1-5)")
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(5),
    ),
]
