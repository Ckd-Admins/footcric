const fs = require("fs");
const path = require("path");

const TARGET_URL = "https://gikotv.amitbala1993.workers.dev/jstr4web.json";
const OUTPUT_PATH = path.join(__dirname, "jst.json");
const KEY = "harshtv2026"; 

function xorEncode(text, key) {
  const textBytes = Buffer.from(text, "utf8");
  const keyBytes = Buffer.from(key, "utf8");
  const out = Buffer.alloc(textBytes.length);
  for (let i = 0; i < textBytes.length; i++) {
    out[i] = textBytes[i] ^ keyBytes[i % keyBytes.length];
  }
  return out.toString("base64");
}

async function main() {
  const headers = {
    "Accept": "*/*",
    "Accept-Language": "en-US,en;q=0.9,hi;q=0.8",
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36",
    "Cache-Control": "no-cache",
    "Pragma": "no-cache",
    "Origin": "https://gikotv.amitbala1993.workers.dev",
    "Referer": "https://gikotv.amitbala1993.workers.dev/",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-origin",
  };

  console.log("Fetching:", TARGET_URL);

  const res = await fetch(TARGET_URL, { headers });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} ${res.statusText}`);
  }

  const text = await res.text();

  // Validate JSON
  try {
    JSON.parse(text);
  } catch (e) {
    throw new Error("Response valid JSON nahi hai: " + e.message);
  }

  const encoded = xorEncode(text, KEY);

  let oldText = "";
  if (fs.existsSync(OUTPUT_PATH)) {
    oldText = fs.readFileSync(OUTPUT_PATH, "utf8");
  }

  if (oldText === encoded) {
    console.log("Content same hai, file update nahi ki.");
    return;
  }

  fs.writeFileSync(OUTPUT_PATH, encoded, "utf8");
  console.log("Saved to:", OUTPUT_PATH);
  console.log("Encoded size:", encoded.length, "bytes");
}

main().catch((err) => {
  console.error("Fetch failed:", err);
  process.exit(1);
});
