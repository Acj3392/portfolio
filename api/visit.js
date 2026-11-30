// Visit alert: the page pings this on load, and it sends a push
// notification through ntfy.sh. The ntfy topic lives in the NTFY_TOPIC
// environment variable on Vercel (never in this public repo).

const BOT_UA = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|embedly|scanner/i;

const decode = (v) => {
  try { return decodeURIComponent(v || ""); } catch { return v || ""; }
};

// Keep tag text short and ASCII so it is safe in a notification header.
const cleanTag = (s) => String(s || "").replace(/[^\w .-]/g, "").trim().slice(0, 40);

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).end();
    return;
  }

  const topic = process.env.NTFY_TOPIC;
  const ua = String(req.headers["user-agent"] || "");
  if (!topic || BOT_UA.test(ua)) {
    res.status(204).end();
    return;
  }

  let body = req.body || {};
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = {}; }
  }

  const h = req.headers;
  const place = [decode(h["x-vercel-ip-city"]), h["x-vercel-ip-country-region"], h["x-vercel-ip-country"]]
    .filter(Boolean)
    .join(", ") || "Unknown location";

  let source = "Direct link or email";
  try {
    if (body.referrer) {
      const host = new URL(body.referrer).hostname.replace(/^www\./, "");
      if (!host.endsWith("vercel.app")) source = host;
    }
  } catch {}

  const device = /Mobi|Android|iPhone|iPad/i.test(ua) ? "Phone" : "Computer";
  const tag = cleanTag(body.ref);

  try {
    await fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: "POST",
      headers: {
        Title: tag ? `Portfolio viewed (${tag})` : "Portfolio viewed",
        Tags: "eyes",
        Click: "https://anna-jay-portfolio.vercel.app/",
      },
      body: `${place}\nFrom: ${source}\nDevice: ${device}`,
    });
  } catch {}

  res.status(204).end();
};
