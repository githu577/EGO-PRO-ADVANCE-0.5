exports.config = {
  name: "fork",
  version: "1.1.0",
  author: "EryXenX",
  countDown: 0,
  role: 0,
  shortDescription: "Fork Link",
  longDescription: "Responds with repo links when 'fork' or 'repository' is mentioned. Cooldown: 10 seconds.",
  category: "system",
  guide: {
    en: "Type 'fork' or 'repository'"
  }
};

const last = {};
const cool = 10000;
const effects = ["avatar_angry", "avatar_laugh", "avatar_cry", "fire", "avatar_love"];

exports.onStart = async function(){};

exports.onChat = async function({event: z, api: y}){
  const t = z.threadID;
  const n = Date.now();
  if(last[t] && n - last[t] < cool) return;

  const m = (z.body || "").toLowerCase().trim();
  if(!m) return;

  if(!m.includes("fork") && !m.includes("repository")) return;

  last[t] = n;

  const body =
`🔗 𝗚𝗶𝘁𝗛𝘂𝗯 𝗙𝗼𝗿𝗸 𝗟𝗶𝗻𝗸:
https://github.com/EryXenX/GoatBot-Pro.git

🦊 𝗚𝗶𝘁𝗟𝗮𝗯 (𝗕𝗮𝗰𝗸𝘂𝗽):
https://gitlab.com/eryxenx/goatbot-pro.git

🎬 𝗦𝗲𝘁𝘂𝗽 𝗧𝘂𝘁𝗼𝗿𝗶𝗮𝗹👇🏼
https://youtu.be/gPf_BFhQz_w?si=T1N6sB2DefeTGq2R`;

  const effect = effects[Math.floor(Math.random() * effects.length)];

  try {
    await y.sendMessage({ body, effect }, t, z.messageID);
  } catch (err) {
    y.sendMessage(body, t, z.messageID);
  }
};
