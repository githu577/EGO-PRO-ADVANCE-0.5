const effects = ["avatar_angry", "avatar_laugh", "avatar_cry", "fire", "avatar_love"];

async function sendWithEffect(api, body, threadID) {
  const post = form => new Promise((resolve, reject) => {
    api.sendMessage(form, threadID, (err, info) => err ? reject(err) : resolve(info));
  });

  const effect = effects[Math.floor(Math.random() * effects.length)];
  try {
    return await post({ body, effect });
  } catch (err) {
    return post({ body });
  }
}

module.exports = {
  config: {
    name: "out",
    version: "2.1",
    author: "EryXenX",
    countDown: 5,
    role: 2,
    shortDescription: "Remove the bot from a group",
    longDescription: "Makes the bot leave the current group or a specific group.",
    category: "owner",
    guide: {
      en: "{pn} [threadID (optional)]",
    },
  },

  onStart: async function ({ api, event, args }) {
    const botID = api.getCurrentUserID();
    const targetThread = args[0] || event.threadID;

    try {
      await sendWithEffect(api, [
        "╭─❍ 👋 Gᴏᴏᴅʙʏᴇ ❍─╮",
        "│ 💔 Bʏᴇ Eᴠᴇʀʏᴏɴᴇ!",
        "│ 🚪 I'ᴍ Lᴇᴀᴠɪɴɢ Tʜᴇ Gʀᴏᴜᴘ",
        "│ ✨ Tᴀᴋᴇ Cᴀʀᴇ",
        "╰──────────────╯"
      ].join("\n"), targetThread);

      await api.removeUserFromGroup(botID, targetThread);

      if (String(targetThread) !== String(event.threadID)) {
        await sendWithEffect(api, [
          "╭─❍ ✅ Dᴏɴᴇ ❍─╮",
          "│ 🚪 Lᴇғᴛ Tʜᴇ Gʀᴏᴜᴘ",
          `│ 🆔 ${targetThread}`,
          "╰──────────────╯"
        ].join("\n"), event.threadID);
      }
    } catch (error) {
      console.error(error);
      return sendWithEffect(api, [
        "╭─❍ ❌ Fᴀɪʟᴇᴅ ❍─╮",
        "│ ⚠️ Cᴏᴜʟᴅɴ'ᴛ Lᴇᴀᴠᴇ Tʜᴇ Gʀᴏᴜᴘ",
        "│ 🔎 Cʜᴇᴄᴋ Tʜᴇ Tʜʀᴇᴀᴅ ID",
        "╰──────────────╯"
      ].join("\n"), event.threadID);
    }
  },
};
