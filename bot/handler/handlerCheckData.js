const { db, utils, GoatBot } = global;
const { config } = GoatBot;
const { log, getText } = utils;
const { creatingThreadData, creatingUserData } = global.client.database;

module.exports = async function (usersData, threadsData, event) {
	const { threadID } = event;
	const senderID = event.senderID || event.author || event.userID;

	// ———————————— CHECK THREAD DATA ———————————— //
	// E2EE threads are not queryable via the normal getThreadInfo/Graph API
	// path — that's what was hanging. Skip DB thread-creation for them;
	// handlerEvents.js supplies a safe default threadData object instead.
	// NOTE: never `return` from the thread block — that used to skip the
	// user check below, and blacklisting the thread in
	// createThreadDataError made handlerEvents drop every later message
	// from that thread (bot received but never replied). Info-fetch
	// failures now create fallback records in the controllers instead.
	if (threadID && !event.isE2EE) {
		try {
			const findInCreatingThreadData = creatingThreadData.find(t => t.threadID == threadID);
			if (!findInCreatingThreadData) {
				if (!global.db.allThreadData.some(t => t.threadID == threadID)) {
					const threadData = await threadsData.create(threadID);
					log.info("DATABASE", `New Thread: ${threadID} | ${threadData.threadName} | ${config.database.type}`);
				}
			}
			else {
				await findInCreatingThreadData.promise;
			}
		}
		catch (err) {
			if (err.name != "DATA_ALREADY_EXISTS")
				log.err("DATABASE", getText("handlerCheckData", "cantCreateThread", threadID), err);
		}
	}


	// ————————————— CHECK USER DATA ————————————— //
	if (senderID) {
		try {
			const findInCreatingUserData = creatingUserData.find(u => u.userID == senderID);
			if (!findInCreatingUserData) {
				if (!db.allUserData.some(u => u.userID == senderID)) {
					const userData = await usersData.create(senderID);
					log.info("DATABASE", `New User: ${senderID} | ${userData.name} | ${config.database.type}`);
				}
			}
			else {
				await findInCreatingUserData.promise;
			}
		}
		catch (err) {
			if (err.name != "DATA_ALREADY_EXISTS")
				log.err("DATABASE", getText("handlerCheckData", "cantCreateUser", senderID), err);
		}
	}
};
