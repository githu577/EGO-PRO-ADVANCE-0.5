// up2.js — EryXenX er nijer uptime command
// Reply jay avatar_angry effect diye (lal HAHA bubble).

const os = require("os");

function formatUptime(totalSeconds) {
	totalSeconds = Math.max(0, Math.floor(totalSeconds));
	const days = Math.floor(totalSeconds / 86400);
	const hours = Math.floor((totalSeconds % 86400) / 3600);
	const minutes = Math.floor((totalSeconds % 3600) / 60);
	const seconds = totalSeconds % 60;
	return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function formatBytes(bytes) {
	if (!bytes || bytes < 0) return "0 B";
	const units = ["B", "KB", "MB", "GB", "TB"];
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < units.length - 1) {
		value /= 1024;
		unit++;
	}
	return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

module.exports = {
	config: {
		name: "up2",
		aliases: ["uptime2"],
		version: "1.0",
		author: "EryXenX",
		countDown: 5,
		role: 0,
		description: {
			en: "show how long the bot has been running"
		},
		category: "info",
		guide: {
			en: "{pn}"
		}
	},

	onStart: async function ({ message, api, event }) {
		const startTime = (global.GoatBot && global.GoatBot.startTime) || (Date.now() - process.uptime() * 1000);
		const uptime = formatUptime((Date.now() - startTime) / 1000);

		const totalMem = os.totalmem();
		const usedMem = totalMem - os.freemem();
		const memPercent = ((usedMem / totalMem) * 100).toFixed(1);
		const botName = (global.GoatBot && global.GoatBot.config && global.GoatBot.config.nickNameBot) || "Goat Bot";
		const commandCount = global.GoatBot && global.GoatBot.commands ? global.GoatBot.commands.size : 0;

		const body = [
			"╭─────────────⭓",
			"│ ⏱️ UPTIME",
			"├─────⭔",
			`│ ${uptime}`,
			"├─────⭔",
			`│ 🐑 Bot: ${botName}`,
			`│ 🧩 Commands: ${commandCount}`,
			`│ 💻 RAM: ${formatBytes(usedMem)} / ${formatBytes(totalMem)} (${memPercent}%)`,
			`│ 🟢 Node: ${process.version}`,
			"╰─ Author: EryXenX"
		].join("\n");

		const effect = "avatar_angry";

		try {
			await message.reply({ body, effect });
		} catch (err) {
			return message.reply(body);
		}
	}
};
