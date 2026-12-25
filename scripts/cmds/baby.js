"use strict";

const axios = require("axios");

const EFFECT = "avatar_love";

const baseApiUrl = async () => {
    return "https://noobs-api.top/dipto";
};

function sendWithLove(api, text, threadID, messageID, callback) {
    const payload = { body: text, effect: EFFECT };
    api.sendMessage(payload, threadID, (err, info) => {
        if (err) {
            return api.sendMessage(text, threadID, callback, messageID);
        }
        if (typeof callback === "function") callback(err, info);
    }, messageID);
}

module.exports.config = {
    name: "baby",
    aliases: ["baby", "bbe", "babe", "bot chan"],
    version: "6.9.2",
    author: "dipto edit by MAMUN",
    countDown: 0,
    role: 0,
    description: "better then all sim simi",
    category: "chat",
    guide: {
        en: "{pn} [anyMessage] OR\nteach [YourMessage] - [Reply1], [Reply2]... OR\nteach react [YourMessage] - [react1], [react2]... OR\nremove [YourMessage] OR\nrm [YourMessage] - [indexNumber] OR\nmsg [YourMessage] OR\nlist OR\nall OR\nedit [YourMessage] - [NewMessage]"
    }
};

module.exports.onStart = async ({ api, event, args, usersData }) => {
    const link = `${await baseApiUrl()}/baby`;
    const dipto = args.join(" ").toLowerCase();
    const uid = event.senderID;
    let command, comd, final;

    try {
        if (!args[0]) {
            const ran = ["Bolo baby", "hum", "type help baby", "type #baby hi"];
            return sendWithLove(api, ran[Math.floor(Math.random() * ran.length)], event.threadID, event.messageID);
        }

        if (args[0] === 'remove') {
            const fina = dipto.replace("remove ", "");
            const dat = (await axios.get(`${link}?remove=${fina}&senderID=${uid}`)).data.message;
            return sendWithLove(api, dat, event.threadID, event.messageID);
        }

        if (args[0] === 'rm' && dipto.includes('-')) {
            const [fi, f] = dipto.replace("rm ", "").split(/\s*-\s*/);
            const da = (await axios.get(`${link}?remove=${fi}&index=${f}`)).data.message;
            return sendWithLove(api, da, event.threadID, event.messageID);
        }

        if (args[0] === 'list') {
            if (args[1] === 'all') {
                const data = (await axios.get(`${link}?list=all`)).data;
                const limit = parseInt(args[2]) || 100;
                const limited = data?.teacher?.teacherList?.slice(0, limit) || [];
                const teachers = await Promise.all(limited.map(async (item) => {
                    const number = Object.keys(item)[0];
                    const value = item[number];
                    const name = await usersData.getName(number).catch(() => number) || "Not found";
                    return { name, value };
                }));
                teachers.sort((a, b) => b.value - a.value);
                const output = teachers.map((t, i) => `${i + 1}/ ${t.name}: ${t.value}`).join('\n');
                return sendWithLove(api, `Total Teach = ${data.length}\n👑 | List of Teachers of baby\n${output}`, event.threadID, event.messageID);
            } else {
                const d = (await axios.get(`${link}?list=all`)).data;
                return sendWithLove(api, `❇️ | Total Teach = ${d.length || "api off"}\n♻️ | Total Response = ${d.responseLength || "api off"}`, event.threadID, event.messageID);
            }
        }

        if (args[0] === 'msg') {
            const fuk = dipto.replace("msg ", "");
            const d = (await axios.get(`${link}?list=${fuk}`)).data.data;
            return sendWithLove(api, `Message ${fuk} = ${d}`, event.threadID, event.messageID);
        }

        if (args[0] === 'edit') {
            const command = dipto.split(/\s*-\s*/)[1];
            if (!command || command.length < 2) return sendWithLove(api, '❌ | Invalid format! Use edit [YourMessage] - [NewReply]', event.threadID, event.messageID);
            const dA = (await axios.get(`${link}?edit=${args[1]}&replace=${command}&senderID=${uid}`)).data.message;
            return sendWithLove(api, `changed ${dA}`, event.threadID, event.messageID);
        }

        if (args[0] === 'teach' && args[1] !== 'amar' && args[1] !== 'react') {
            [comd, command] = dipto.split(/\s*-\s*/);
            final = comd.replace("teach ", "");
            if (!command || command.length < 2) return sendWithLove(api, '❌ | Invalid format!', event.threadID, event.messageID);
            const re = await axios.get(`${link}?teach=${final}&reply=${command}&senderID=${uid}&threadID=${event.threadID}`);
            const tex = re.data.message;
            const teacher = (await usersData.get(re.data.teacher))?.name || "Unknown";
            return sendWithLove(api, `✅ Replies added ${tex}\nTeacher: ${teacher}\nTeachs: ${re.data.teachs}`, event.threadID, event.messageID);
        }

        if (args[0] === 'teach' && args[1] === 'amar') {
            [comd, command] = dipto.split(/\s*-\s*/);
            final = comd.replace("teach ", "");
            if (!command || command.length < 2) return sendWithLove(api, '❌ | Invalid format!', event.threadID, event.messageID);
            const tex = (await axios.get(`${link}?teach=${final}&senderID=${uid}&reply=${command}&key=intro`)).data.message;
            return sendWithLove(api, `✅ Replies added ${tex}`, event.threadID, event.messageID);
        }

        if (args[0] === 'teach' && args[1] === 'react') {
            [comd, command] = dipto.split(/\s*-\s*/);
            final = comd.replace("teach react ", "");
            if (!command || command.length < 2) return sendWithLove(api, '❌ | Invalid format!', event.threadID, event.messageID);
            const tex = (await axios.get(`${link}?teach=${final}&react=${command}`)).data.message;
            return sendWithLove(api, `✅ Replies added ${tex}`, event.threadID, event.messageID);
        }

        if (dipto.includes('amar name ki') || dipto.includes('amr nam ki') || dipto.includes('amar nam ki') || dipto.includes('amr name ki') || dipto.includes('whats my name')) {
            const data = (await axios.get(`${link}?text=amar name ki&senderID=${uid}&key=intro`)).data.reply;
            return sendWithLove(api, data, event.threadID, event.messageID);
        }

        const d = (await axios.get(`${link}?text=${encodeURIComponent(dipto)}&senderID=${uid}&font=1`)).data.reply;
        sendWithLove(api, d, event.threadID, event.messageID, (error, info) => {
            if (info && global.GoatBot) {
                global.GoatBot.onReply.set(info.messageID, {
                    commandName: module.exports.config.name,
                    type: "reply",
                    messageID: info.messageID,
                    author: event.senderID,
                    d,
                    apiUrl: link
                });
            }
        });

    } catch (e) {
        console.error(e);
        sendWithLove(api, "Check console for error", event.threadID, event.messageID);
    }
};

module.exports.onReply = async ({ api, event, Reply }) => {
    try {
        if (event.type === "message_reply") {
            const link = await baseApiUrl();
            const a = (await axios.get(`${link}/baby?text=${encodeURIComponent(event.body?.toLowerCase())}&senderID=${event.senderID}&font=1`)).data.reply;
            sendWithLove(api, a, event.threadID, event.messageID, (error, info) => {
                if (info && global.GoatBot) {
                    global.GoatBot.onReply.set(info.messageID, {
                        commandName: module.exports.config.name,
                        type: "reply",
                        messageID: info.messageID,
                        author: event.senderID,
                        a
                    });
                }
            });
        }
    } catch (err) {
        return sendWithLove(api, `Error: ${err.message}`, event.threadID, event.messageID);
    }
};

module.exports.onChat = async ({ api, event }) => {
    try {
        if (!event.body) return;
        const body = event.body.toLowerCase();

        if (body.startsWith("baby") || body.startsWith("bby") || body.startsWith("pokiee") || body.startsWith("bow jan") || body.startsWith("babu") || body.startsWith("janu")) {
            const arr = body.replace(/^\S+\s*/, "").trim();

            const randomReplies = [
                "Oiii বাবুuu কোথায় তুমি? 🥺💗",
                "হ্যাঁ গো পাগলুuu বলো নাaa 🎀",
                "Awww কী হয়েছে সোনাaa? 🥹💕",
                "এই যে তোমার Pookie হাজিরrr 🧸",
                "কি গোoo আমাকে ডাকছো নাকি? 🙈",
                "হুমমম জানু বলো, শুনছি তোoo 😽💞",
                "Omg বাবাইইই এত cute কেন তুমি? 🥺",
                "আসছি গোoo আমার cutieee 🦋",
                "কী করো তুমি পিচ্চি বাবুuu? 🌸",
                "Heheee তোমার baby এখানেee 💗",
                "ওইইই সোনাপাখি ডাকছো কেনnn? 🐣",
                "Awww আমার মিষ্টি পাগলটাaa 😭💕",
                "বলো না গো jaanuuu 🥹",
                "কি চাই তোমার baby থেকে? 🎀",
                "হায়য়য় এত আদর করে ডাকো কেন? 🙈",
                "এই যে আমি আছি তোoo পাগলু 🫶",
                "Oiiiii আমার cute babu কোথায়? 🧸",
                "মন খারাপ নাকি সোনাaa? 🥺",
                "Heheee কে আমার নাম ধরে ডাকলোoo? 💞",
                "তোমার জন্যই তো online আছি বাবুuu 🌷",
                "আচ্ছা বলো পিচ্চি, কী হয়েছে? 💗",
                "Uffff কী মিষ্টি ডাক তোমারrr 😭",
                "আমাকে miss করছিলে নাকি জানুoo? 🙈",
                "হুমমম বলো আমার sunshineee ☀️",
                "Pookieeee তোমার কথা শুনতে readyyy 🎀",
                "এইইই বাবু এত চুপ কেনnn? 🥹",
                "আদুরে বাবুটা আমারrr 🧸💕",
                "Oiii shonaaa কোথায় হারাইলা? 😽",
                "তুমি ডাকলে আর না এসে পারি নাকি? 🥺",
                "Awww জানুটা আমার কী করেee? 💗",
                "কি গো মিষ্টি, আমাকে মনে পড়েছে? 🌸",
                "Hehehe বাবুটা আবার ডাকছেee 🙈",
                "একটু আদর করবে নাaa? 🎀",
                "এই যে cutieee তোমার অপেক্ষায় আছি 🦋",
                "বলো সোনা, তোমার সব কথা শুনবোoo 💞",
                "ওই আমার পাগলি/পাগলটাaa 😭💕",
                "কী ব্যাপারrr এত cute ডাক কেন? 🥹",
                "হুমমম baby mode ONNN 🧸",
                "তোমার Pookie কিন্তু রাগ করবেee 😤💗",
                "আয় হায় বাবুটা আমারrr 🥺👉👈",
                "কি গো jaan, খেয়েছো তোoo? 🌷",
                "Awww তুমি তো একদম মিষ্টিii 💕",
                "এই যে সোনামণি হাজিরrr 🎀",
                "কী হয়েছে আমার little cutieee? 🥹",
                "হুমমম তোমার জন্য একটা huggg 🧸",
                "Oiii পিচ্চি, এদিকে আসোoo 🙈",
                "বাবুuu একটু হাসো না প্লিজ্জ 🥺",
                "আমার Pookie কি আমাকে খুঁজছেee? 💗",
                "Heheee এত ডাকাডাকি কেন গোoo? 😽",
                "তোমার baby সবসময় readyyy 🎀",
                "আচ্ছা বাবু, এবার বলো কী চাই? 🦋",
                "ওইইই দুষ্টুটা আবার হাজিরrr 😭",
                "তুমি ডাকলেই আমার reply চলে আসেee 💞",
                "Awww সোনা, কী সুন্দর করে ডাকোoo 🥹",
                "হ্যাঁ গোoo আমার মিষ্টি বাবু 💗",
                "একটু smile দাও নাaa cutieee 🌸",
                "Pookie তোমার সাথে কথা বলবেee 🧸",
                "এইইই জানু, কোথায় ছিলে এতক্ষণ? 🙈",
                "আমার cute মানুষটা আবার ডাকছেee 💕",
                "বলো বাবুuu, আমি শুনছি তোoo 🥺",
                "Love you না বললেও তুমি cuteee 🎀"
            ];

            // যদি শুধু কাস্টম নাম দিয়ে ডাকে (যেমন: baby, bby, janu)
            if (!arr) {
                const replyText = randomReplies[Math.floor(Math.random() * randomReplies.length)];
                return sendWithLove(api, replyText, event.threadID, event.messageID, (error, info) => {
                    if (info && global.GoatBot) {
                        global.GoatBot.onReply.set(info.messageID, {
                            commandName: module.exports.config.name,
                            type: "reply",
                            messageID: info.messageID,
                            author: event.senderID
                        });
                    }
                });
            }

            // যদি নামের সাথে অন্য কিছু লেখে (যেমন: baby hi)
            const link = await baseApiUrl();
            const res = await axios.get(`${link}/baby?text=${encodeURIComponent(arr)}&senderID=${event.senderID}&font=1`);
            const a = res.data.reply;

            sendWithLove(api, a, event.threadID, event.messageID, (error, info) => {
                if (info && global.GoatBot) {
                    global.GoatBot.onReply.set(info.messageID, {
                        commandName: module.exports.config.name,
                        type: "reply",
                        messageID: info.messageID,
                        author: event.senderID,
                        a
                    });
                }
            });
        }
    } catch (err) {
        console.error(err);
    }
};
