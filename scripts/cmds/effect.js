const FX = [
	{ id: "love", icon: "❤️" },
	{ id: "fire", icon: "🔥" },
	{ id: "celebration", icon: "🎉" },
	{ id: "gift_wrap", icon: "🎁" },
	{ id: "avatar_love", icon: "🥰", solo: true },
	{ id: "avatar_laugh", icon: "😂", solo: true },
	{ id: "avatar_angry", icon: "😡", solo: true },
	{ id: "avatar_cry", icon: "😭", solo: true }
];

function findFx(key) {
	if (key === "r" || key === "random")
		return FX[Math.floor(Math.random() * FX.length)];
	return FX[Number(key) - 1] || FX.find(fx => fx.id === key);
}

function menu(cmd) {
	const rows = FX.map((fx, i) => `  ${fx.icon}  ${i + 1} ➜ ${fx.id}`);
	return [
		"⟪ ⚡ FX STUDIO ⚡ ⟫",
		"",
		...rows,
		"",
		"◆━━━━━━━━━━━━◆",
		`▸ ${cmd} 2 hello`,
		`▸ ${cmd} r hello  (random)`,
		`▸ Reply + ${cmd} fire`
	].join("\n");
}

module.exports = {
	config: {
		name: "effect",
		aliases: ["fx"],
		version: "1.0",
		author: "EryXenX",
		countDown: 5,
		role: 0,
		description: {
			en: "send text with a Messenger effect"
		},
		category: "fun",
		guide: {
			en: "{pn} <number | name | r> <text>"
		}
	},

	onStart: async function ({ api, event, args, commandName }) {
		const { threadID, messageID, messageReply } = event;
		const cmd = global.utils.getPrefix(threadID) + commandName;
		const say = text => api.sendMessage(text, threadID, messageID);

		if (!args.length)
			return say(menu(cmd));

		const fx = findFx(args[0].toLowerCase());
		if (!fx)
			return say(`⟪ 🚫 ⟫ "${args[0]}" nei. List dekhte: ${cmd}`);

		const text = args.slice(1).join(" ") || (messageReply && messageReply.body) || "";
		if (!text && !fx.solo)
			return say(`⟪ ✏️ ⟫ Text dao: ${cmd} ${fx.id} hello`);

		try {
			await api.sendMessage({ body: text || " ", effect: fx.id }, threadID);
		} catch (err) {
			console.error(err);
			return say("⟪ 💥 ⟫ Effect ta pathano gelo na.");
		}
	}
};
