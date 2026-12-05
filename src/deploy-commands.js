import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { REST, Routes } from "discord.js";
import { config } from "./config.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const commands = [];
const commandFiles = readdirSync(join(__dirname, "commands")).filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = await import(pathToFileURL(join(__dirname, "commands", file)).href);
  if (!command.data) {
    console.warn(`[deploy] Skipping ${file}: missing "data" export.`);
    continue;
  }
  commands.push(command.data.toJSON());
}

const rest = new REST({ version: "10" }).setToken(config.token);
const route = config.guildId
  ? Routes.applicationGuildCommands(config.clientId, config.guildId)
  : Routes.applicationCommands(config.clientId);

try {
  const body = await rest.put(route, { body: commands });
  const scope = config.guildId ? `guild ${config.guildId}` : "globally (may take up to 1 hour)";
  console.log(`[deploy] Registered ${body.length} slash commands ${scope}.`);
} catch (error) {
  console.error("[deploy] Failed to register commands:", error);
  process.exit(1);
}
