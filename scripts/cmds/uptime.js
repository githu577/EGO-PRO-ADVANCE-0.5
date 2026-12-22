const os = require("os");
const fs = require("fs");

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

function progressBar(percent) {
	const filled = Math.min(10, Math.max(0, Math.round(percent / 10)));
	return "▰".repeat(filled) + "▱".repeat(10 - filled);
}

function cpuSnapshot() {
	let idle = 0;
	let total = 0;
	for (const cpu of os.cpus()) {
		idle += cpu.times.idle;
		total += Object.values(cpu.times).reduce((a, b) => a + b, 0);
	}
	return { idle, total };
}

async function getCpuLoad() {
	const start = cpuSnapshot();
	await new Promise(resolve => setTimeout(resolve, 500));
	const end = cpuSnapshot();
	const total = end.total - start.total;
	if (total <= 0) return 0;
	return (1 - (end.idle - start.idle) / total) * 100;
}

function getDisk() {
	try {
		const s = fs.statfsSync(process.cwd());
		const total = s.blocks * s.bsize;
		const used = total - s.bfree * s.bsize;
		return `${formatBytes(used)} / ${formatBytes(total)}`;
	} catch (err) {
		return "N/A";
	}
}

function getPingStatus(ping) {
	if (ping < 500) return "Good 🟢";
	if (ping < 1500) return "Normal 🟡";
	return "Slow 🔴";
}

module.exports = {
	config: {
		name: "uptime",
		aliases: ["up", "upt"],
		version: "1.3",
		author: "EryXenX",
		countDown: 5,
		role: 0,
		description: {
			en: "show bot uptime and system status"
		},
		category: "info",
		guide: {
			en: "{pn}"
		}
	},

	onStart: async function ({ message, event }) {
		const ping = Math.max(0, Date.now() - Number(event.timestamp || Date.now()));
		const startTime = (global.GoatBot && global.GoatBot.startTime) || (Date.now() - process.uptime() * 1000);
		const uptime = formatUptime((Date.now() - startTime) / 1000);
		const startedAt = new Date(startTime).toLocaleString("en-GB", {
			timeZone: "Asia/Dhaka",
			day: "2-digit",
			month: "short",
			hour: "2-digit",
			minute: "2-digit",
			hour12: true
		});

		const totalMem = os.totalmem();
		const usedMem = totalMem - os.freemem();
		const memPercent = (usedMem / totalMem) * 100;
		const cpuLoad = await getCpuLoad();

		const body = [
			"╭───〔 ⚡ BOT STATUS 〕───⭓",
			"│",
			"│ ⏱️ Bot Uptime",
			`│ ➤ ${uptime}`,
			`│ 🚀 Started: ${startedAt}`,
			"│",
			"├───〔 💻 SYSTEM 〕",
			`│ 📶 Ping: ${ping} ms (${getPingStatus(ping)})`,
			`│ 🧠 RAM: ${formatBytes(usedMem)} / ${formatBytes(totalMem)}`,
			`│ ${progressBar(memPercent)} ${memPercent.toFixed(1)}%`,
			`│ 🤖 Bot RAM: ${formatBytes(process.memoryUsage().rss)}`,
			`│ ⚙️ CPU: ${os.cpus().length} Core | Load ${cpuLoad.toFixed(1)}%`,
			`│ ${progressBar(cpuLoad)}`,
			`│ 💾 Disk: ${getDisk()}`,
			`│ 🖥️ OS: ${os.type()} ${os.arch()}`,
			`│ 🕒 Server Uptime: ${formatUptime(os.uptime())}`,
			`│ 🟢 Node: ${process.version}`,
			"╰───────────────⭓"
		].join("\n");

		const effects = ["avatar_angry", "avatar_laugh", "avatar_cry", "fire", "avatar_love"];
		const effect = effects[Math.floor(Math.random() * effects.length)];

		try {
			await message.reply({ body, effect });
		} catch (err) {
			return message.reply(body);
		}
	}
};
