
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_URL =
  "https://raw.githubusercontent.com/sm-monirulislam/Upcoming-and-Live-Sports-Data/main/Sports_data.json";

const OUTPUT_FILE = path.join(
  __dirname,
  "sports-data-with-ids.json"
);

const HEADERS = {
  Accept: "application/json",
  "User-Agent": "Mozilla/5.0"
};

// SHA-256 deterministic hash
function hash(value, length = 10) {
  return crypto
    .createHash("sha256")
    .update(String(value))
    .digest("hex")
    .toUpperCase()
    .slice(0, length);
}

// Globally unique deterministic ID generator
function createUniqueId(prefix, source, usedIds) {
  const baseHash = crypto
    .createHash("sha256")
    .update(String(source))
    .digest("hex")
    .toUpperCase();

  // Increase hash length if a collision occurs
  for (let length = 10; length <= 64; length += 2) {
    const candidate = `${prefix}_${baseHash.slice(0, length)}`;

    if (!usedIds.has(candidate)) {
      usedIds.add(candidate);
      return candidate;
    }
  }

  // Handles identical duplicate records
  let index = 2;

  while (usedIds.has(`${prefix}_${baseHash}_${index}`)) {
    index++;
  }

  const candidate = `${prefix}_${baseHash}_${index}`;
  usedIds.add(candidate);

  return candidate;
}

async function fetchJson(url) {
  const response = await fetch(url, {
    method: "GET",
    headers: HEADERS
  });

  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status}: ${response.statusText}`
    );
  }

  return response.json();
}

async function main() {
  console.log("[1/3] Fetching sports data...");

  const data = await fetchJson(API_URL);

  if (!Array.isArray(data.matches)) {
    throw new Error("Invalid JSON: matches array not found");
  }

  console.log(
    `[2/3] Generating IDs for ${data.matches.length} matches...`
  );

  // One global uniqueness Set
  const usedIds = new Set();

  let matchCount = 0;
  let streamCount = 0;

  const matches = data.matches.map((match) => {
    const info = match.eventInfo || {};

    // Stable match identity
    const matchSource = [
      match.Category || "",
      match.event_name || "",
      info.teamA || "",
      info.teamB || "",
      info.startTime || ""
    ].join("|");

    const matchId = createUniqueId(
      "M",
      matchSource,
      usedIds
    );

    matchCount++;

    // Generate unique IDs for each stream
    const streams = (
      Array.isArray(match.streams) ? match.streams : []
    ).map((stream) => {
      const streamSource = [
        matchId,
        stream.channel_name || "",
        stream.stream_url || ""
      ].join("|");

      const streamId = createUniqueId(
        "S",
        streamSource,
        usedIds
      );

      streamCount++;

      return {
        ...stream,
        stream_id: streamId
      };
    });

    return {
      ...match,
      match_id: matchId,
      streams
    };
  });

  // Preserve all original top-level properties
  const output = {
    ...data,
    matches
  };

  console.log("[3/3] Saving output...");

  await fs.writeFile(
    OUTPUT_FILE,
    JSON.stringify(output, null, 2) + "\n",
    "utf8"
  );

  console.log("\n========== SUCCESS ==========");
  console.log(`Total matches : ${matchCount}`);
  console.log(`Total streams : ${streamCount}`);
  console.log(`Unique IDs    : ${usedIds.size}`);
  console.log(`Output file   : ${OUTPUT_FILE}`);
  console.log("=============================");
}

main().catch((error) => {
  console.error("[ERROR]", error.message);
  process.exit(1);
});
