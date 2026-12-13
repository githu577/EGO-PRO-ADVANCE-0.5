// Message counts are bumped in memory immediately (so /count is always
// exact) and persisted to DB in batches — was a full members-array DB
// write through the serial queue on EVERY message.
const pendingCounts = new Map(); // threadID -> Map(senderID -> delta not yet persisted)
const creatingMembers = new Set();
let pendingTotal = 0;
let flushTimer = null;
let countThreadsData = null;

function scheduleCountFlush() {
	if (pendingTotal >= 50) {
		flushCounts();
		return;
	}
	if (flushTimer)
		return;
	flushTimer = setTimeout(flushCounts, 5000);
	if (flushTimer.unref)
		flushTimer.unref();
}

async function flushCounts() {
	if (flushTimer) {
		clearTimeout(flushTimer);
		flushTimer = null;
	}
	if (!countThreadsData || pendingCounts.size === 0)
		return;
	const batch = new Map(pendingCounts);
	pendingCounts.clear();
	pendingTotal = 0;
	for (const [threadID, deltas] of batch) {
		const threadInMem = global.db.allThreadData.find(t => t.threadID == threadID);
		if (!threadInMem)
			continue;
		try {
			const membersSnapshot = JSON.parse(JSON.stringify(threadInMem.members || []));
			await countThreadsData.set(threadID, membersSnapshot, "members");
			// set() replaces the in-memory thread object; counts that arrived
			// during the write were applied to the old object — re-apply them
			const during = pendingCounts.get(threadID);
			if (during) {
				const current = global.db.allThreadData.find(t => t.threadID == threadID);
				if (current && Array.isArray(current.members)) {
					for (const [senderID, delta] of during) {
						const member = current.members.find(user => user.userID == senderID);
						if (member)
							member.count = (member.count || 0) + delta;
					}
				}
			}
		} catch {
			// persistence failed: re-queue deltas, in-memory counts stay correct
			let retry = pendingCounts.get(threadID);
			if (!retry) {
				retry = new Map();
				pendingCounts.set(threadID, retry);
			}
			for (const [senderID, delta] of deltas) {
				retry.set(senderID, (retry.get(senderID) || 0) + delta);
				pendingTotal += delta;
			}
		}
	}
	if (pendingCounts.size > 0)
		scheduleCountFlush();
}

module.exports = {
	config: {
		name: "count",
		version: "1.3",
		author: "NTKhang",
		countDown: 5,
		role: 0,
		description: {
			vi: "Xem số lượng tin nhắn của tất cả thành viên hoặc bản thân (tính từ lúc bot vào nhóm)",
			en: "View the number of messages of all members or yourself (since the bot joined the group)"
		},
		category: "box chat",
		guide: {
			vi: "   {pn}: dùng để xem số lượng tin nhắn của bạn"
				+ "\n   {pn} @tag: dùng để xem số lượng tin nhắn của những người được tag"
				+ "\n   {pn} all: dùng để xem số lượng tin nhắn của tất cả thành viên",
			en: "   {pn}: used to view the number of messages of you"
				+ "\n   {pn} @tag: used to view the number of messages of those tagged"
				+ "\n   {pn} all: used to view the number of messages of all members"
		}
	},

	langs: {
		vi: {
			count: "Số tin nhắn của các thành viên:",
			endMessage: "Những người không có tên trong danh sách là chưa gửi tin nhắn nào.",
			page: "Trang [%1/%2]",
			reply: "Phản hồi tin nhắn này kèm số trang để xem tiếp",
			result: "%1 hạng %2 với %3 tin nhắn",
			yourResult: "Bạn đứng hạng %1 và đã gửi %2 tin nhắn trong nhóm này",
			invalidPage: "Số trang không hợp lệ"
		},
		en: {
			count: "Number of messages of members:",
			endMessage: "Those who do not have a name in the list have not sent any messages.",
			page: "Page [%1/%2]",
			reply: "Reply to this message with the page number to view more",
			result: "%1 rank %2 with %3 messages",
			yourResult: "You are ranked %1 and have sent %2 messages in this group",
			invalidPage: "Invalid page number"
		}
	},

	onStart: async function ({ args, threadsData, message, event, api, commandName, getLang }) {
		const { threadID, senderID } = event;
		const threadData = await threadsData.get(threadID);
		const { members } = threadData;
		const usersInGroup = (await api.getThreadInfo(threadID)).participantIDs;
		let arraySort = [];
		for (const user of members) {
			if (!usersInGroup.includes(user.userID))
				continue;
			const charac = "️️️️️️️️️️️️️️️️️"; // This character is banned from facebook chat (it is not an empty string)
			arraySort.push({
				name: user.name.includes(charac) ? `Uid: ${user.userID}` : user.name,
				count: user.count,
				uid: user.userID
			});
		}
		let stt = 1;
		arraySort.sort((a, b) => b.count - a.count);
		arraySort.map(item => item.stt = stt++);

		if (args[0]) {
			if (args[0].toLowerCase() == "all") {
				let msg = getLang("count");
				const endMessage = getLang("endMessage");
				for (const item of arraySort) {
					if (item.count > 0)
						msg += `\n${item.stt}/ ${item.name}: ${item.count}`;
				}

				if ((msg + endMessage).length > 19999) {
					msg = "";
					let page = parseInt(args[1]);
					if (isNaN(page))
						page = 1;
					const splitPage = global.utils.splitPage(arraySort, 50);
					arraySort = splitPage.allPage[page - 1];
					for (const item of arraySort) {
						if (item.count > 0)
							msg += `\n${item.stt}/ ${item.name}: ${item.count}`;
					}
					msg += getLang("page", page, splitPage.totalPage)
						+ `\n${getLang("reply")}`
						+ `\n\n${endMessage}`;

					return message.reply(msg, (err, info) => {
						if (err)
							return message.err(err);
						global.GoatBot.onReply.set(info.messageID, {
							commandName,
							messageID: info.messageID,
							splitPage,
							author: senderID
						});
					});
				}
				message.reply(msg);
			}
			else if (event.mentions) {
				let msg = "";
				for (const id in event.mentions) {
					const findUser = arraySort.find(item => item.uid == id);
					msg += `\n${getLang("result", findUser.name, findUser.stt, findUser.count)}`;
				}
				message.reply(msg);
			}
		}
		else {
			const findUser = arraySort.find(item => item.uid == senderID);
			return message.reply(getLang("yourResult", findUser.stt, findUser.count));
		}
	},

	onReply: ({ message, event, Reply, commandName, getLang }) => {
		const { senderID, body } = event;
		const { author, splitPage } = Reply;
		if (author != senderID)
			return;
		const page = parseInt(body);
		if (isNaN(page) || page < 1 || page > splitPage.totalPage)
			return message.reply(getLang("invalidPage"));
		let msg = getLang("count");
		const endMessage = getLang("endMessage");
		const arraySort = splitPage.allPage[page - 1];
		for (const item of arraySort) {
			if (item.count > 0)
				msg += `\n${item.stt}/ ${item.name}: ${item.count}`;
		}
		msg += getLang("page", page, splitPage.totalPage)
			+ "\n" + getLang("reply")
			+ "\n\n" + endMessage;
		message.reply(msg, (err, info) => {
			if (err)
				return message.err(err);
			message.unsend(Reply.messageID);
			global.GoatBot.onReply.set(info.messageID, {
				commandName,
				messageID: info.messageID,
				splitPage,
				author: senderID
			});
		});
	},

	onChat: async ({ usersData, threadsData, event }) => {
		const { senderID, threadID } = event;
		countThreadsData = threadsData;
		const threadInMem = global.db.allThreadData.find(t => t.threadID == threadID);
		const findMember = threadInMem && Array.isArray(threadInMem.members)
			? threadInMem.members.find(user => user.userID == senderID)
			: null;
		if (!findMember) {
			// rare path (new member / thread not loaded): original behaviour,
			// fire-and-forget so it never delays other hooks
			const key = `${threadID}:${senderID}`;
			if (creatingMembers.has(key))
				return;
			creatingMembers.add(key);
			(async () => {
				try {
					const members = await threadsData.get(threadID, "members");
					const member = members.find(user => user.userID == senderID);
					if (!member) {
						members.push({
							userID: senderID,
							name: await usersData.getName(senderID),
							nickname: null,
							inGroup: true,
							count: 1
						});
					}
					else
						member.count += 1;
					await threadsData.set(threadID, members, "members");
				} catch { }
				finally {
					creatingMembers.delete(key);
				}
			})();
			return;
		}
		findMember.count = (findMember.count || 0) + 1;
		let deltas = pendingCounts.get(threadID);
		if (!deltas) {
			deltas = new Map();
			pendingCounts.set(threadID, deltas);
		}
		deltas.set(senderID, (deltas.get(senderID) || 0) + 1);
		pendingTotal++;
		scheduleCountFlush();
	}

};
