import "dotenv/config";
import { readdirSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "discord.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const emojiDir = join(__dirname, "..", "assets", "emojis");

if (!process.env.DISCORD_TOKEN) {
  console.error("Missing DISCORD_TOKEN in .env");
  process.exit(1);
}

const client = new Client({ intents: [] });

try {
  await client.login(process.env.DISCORD_TOKEN);

  const existing = await client.application.emojis.fetch();
  const names = new Set(existing.map((emoji) => emoji.name));
  const files = readdirSync(emojiDir)
    .filter((file) => file.endsWith(".png"))
    .sort();

  let created = 0;
  for (const file of files) {
    const name = basename(file, ".png");
    if (names.has(name)) {
      console.log(`skip    ${name} (already uploaded)`);
      continue;
    }

    const emoji = await client.application.emojis.create({
      attachment: join(emojiDir, file),
      name,
    });
    console.log(`created ${emoji.name} (${emoji.id})`);
    created += 1;
  }

  console.log(`Done: ${created} created, ${files.length - created} already existed.`);
} catch (error) {
  console.error(`Emoji upload failed: ${error?.message ?? error}`);
  process.exitCode = 1;
} finally {
  await client.destroy();
}
