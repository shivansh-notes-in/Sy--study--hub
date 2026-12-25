import fs from "node:fs";

// Yahan trusted RSS/Atom feeds daalo (abhi placeholder hai — official/verified feed URLs daalna)
const FEEDS = [
  // { source: "Official Feed", url: "https://example.com/rss.xml" }
];

function stripTags(str = "") {
  return str.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function parseItems(xml, source) {
  const matches = [...xml.matchAll(/<item\b[\s\S]*?<\/item>|<entry\b[\s\S]*?<\/entry>/gi)];
  return matches.slice(0, 8).map((m) => {
    const block = m[0];
    const title = stripTags((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || "Update");
    const linkMatch =
      block.match(/<link[^>]*>([^<]+)<\/link>/i) ||
      block.match(/<link[^>]*href=["']([^"']+)["']/i);
    const url = (linkMatch ? linkMatch[1] : "").trim();
    const desc = stripTags(
      (block.match(/<description[^>]*>([\s\S]*?)<\/description>|<summary[^>]*>([\s\S]*?)<\/summary>/i) || [])[1] || ""
    ).slice(0, 180);

    return {
      title,
      detail: desc ? `${desc} (${source})` : source,
      url
    };
  });
}

async function main() {
  const existingPath = "alerts.json";
  const existing = fs.existsSync(existingPath)
    ? JSON.parse(fs.readFileSync(existingPath, "utf8"))
    : [];

  const collected = [];
  for (const f of FEEDS) {
    try {
      const res = await fetch(f.url, { headers: { "User-Agent": "SyStudyHubBot/1.0" } });
      if (!res.ok) continue;
      const xml = await res.text();
      collected.push(...parseItems(xml, f.source));
    } catch {
      // Feed down ho to purana alerts.json safe rahega
    }
  }

  if (collected.length > 0) {
    const seen = new Set();
    const merged = [...collected, ...existing].filter((item) => {
      const key = `${item.title}|${item.url}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, 25);

    fs.writeFileSync(existingPath, JSON.stringify(merged, null, 2) + "\n");
  }
}

main();
