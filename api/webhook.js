const crypto = require("crypto");

const BOT_TOKEN = process.env.BOT_TOKEN;
const BOT_NAME = "𝗛𝗢𝗠𝗘 𝗢𝗙 𝗦𝗢𝗖𝗜𝗔𝗟𝗦 𝟮𝗙𝗔 𝗕𝗢𝗧";
const BOT_USERNAME = "@homeofaocial2fabot";

const CHANNELS = [
  { name: "channel 1", username: "@Homeofsocialexclusivetools", url: "https://t.me/Homeofsocialexclusivetools" },
  { name: "channel 2", username: "@homeofsocialbackup", url: "https://t.me/homeofsocialbackup" },
  { name: "channel 3", username: "@anointedhubbots", url: "https://t.me/anointedhubbots" }
];

async function tg(method, data) {
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  return res.json();
}

const sleep = ms => new Promise(r => setTimeout(r, ms));
const bar = p => "▓".repeat(Math.round(p / 10)) + "░".repeat(10 - Math.round(p / 10));

async function joinedAll(userId) {
  for (const ch of CHANNELS) {
    try {
      const res = await tg("getChatMember", { chat_id: ch.username, user_id: userId });
      if (!res.ok) return false;
      if (!["creator", "administrator", "member", "restricted"].includes(res.result.status)) return false;
    } catch (e) { return false; }
  }
  return true;
}

const joinKeyboard = () => ({
  inline_keyboard: [
    [{ text: "channel 1", url: CHANNELS[0].url }],
    [{ text: "channel 2", url: CHANNELS[1].url }],
    [{ text: "channel 3", url: CHANNELS[2].url }],
    [{ text: "✅ I HAVE JOINED", callback_data: "check_join" }]
  ]
});

const mainKeyboard = () => ({
  inline_keyboard: [
    [{ text: "🔐 GENERATE 2FA CODE", callback_data: "generate" }],
    [{ text: "📖 HOW TO USE", callback_data: "how" }]
  ]
});

const backKeyboard = () => ({
  inline_keyboard: [[{ text: "🔙 BACK", callback_data: "home" }]]
});

// Automatic robotic motion
async function robotic(chatId, title, frames) {
  await tg("sendChatAction", { chat_id: chatId, action: "typing" });

  const sent = await tg("sendMessage", {
    chat_id: chatId,
    text: `<code>[ ${title} ]</code>\n\n<b>🤖 ${frames[0][0]}</b>\n<code>${bar(frames[0][1])} ${frames[0][1]}%</code>`,
    parse_mode: "HTML"
  });

  const id = sent.result && sent.result.message_id;
  if (!id) return null;

  for (let i = 1; i < frames.length; i++) {
    await sleep(380);
    await tg("sendChatAction", { chat_id: chatId, action: "typing" });
    await tg("editMessageText", {
      chat_id: chatId,
      message_id: id,
      text: `<code>[ ${title} ]</code>\n\n<b>🤖 ${frames[i][0]}</b>\n<code>${bar(frames[i][1])} ${frames[i][1]}%</code>`,
      parse_mode: "HTML"
    });
  }

  await sleep(300);
  return id;
}

async function editOrSend(chatId, messageId, text, keyboard) {
  if (messageId) {
    const res = await tg("editMessageText", {
      chat_id: chatId, message_id: messageId, text,
      parse_mode: "HTML", reply_markup: keyboard
    });
    if (res.ok) return res;
  }
  return tg("sendMessage", {
    chat_id: chatId, text, parse_mode: "HTML", reply_markup: keyboard
  });
}

async function sendJoin(chatId, messageId) {
  const text =
    `<b>${BOT_NAME}</b>\n${BOT_USERNAME}\n\n` +
    `<blockquote><b>🔒 ACCESS LOCKED</b>\nTap <b>channel 1</b>, <b>channel 2</b> and <b>channel 3</b> to join.\nAfter joining all, press <b>I HAVE JOINED</b>.</blockquote>`;
  return editOrSend(chatId, messageId, text, joinKeyboard());
}

async function sendHome(chatId, messageId) {
  const text =
    `<b>${BOT_NAME}</b>\n\n` +
    `<blockquote>Send your 2FA secret key and get your 6-digit code instantly.\n\nFast. Secure. Automatic.</blockquote>\n\n` +
    `Press <b>GENERATE 2FA CODE</b> or just paste your secret key here.`;
  return editOrSend(chatId, messageId, text, mainKeyboard());
}

async function roboticStart(chatId, userId) {
  const id = await robotic(chatId, "SYSTEM BOOTING", [
    ["STARTING ROBOTIC ENGINE", 20],
    ["SCANNING USER ACCESS", 45],
    ["CHECKING CHANNEL 1 • 2 • 3", 75],
    ["ACCESS CHECK COMPLETE", 100]
  ]);

  if (await joinedAll(userId)) return sendHome(chatId, id);
  return sendJoin(chatId, id);
}

function cleanSecret(input) {
  let text = String(input || "").trim();
  if (text.toLowerCase().startsWith("otpauth://")) {
    try { text = new URL(text).searchParams.get("secret") || ""; }
    catch (e) { return ""; }
  }
  return text.toUpperCase().replace(/[\s\-_]/g, "").replace(/=+$/g, "");
}

function base32Decode(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  const bytes = [];
  for (const char of secret) {
    const value = alphabet.indexOf(char);
    if (value === -1) throw new Error("Invalid key");
    bits += value.toString(2).padStart(5, "0");
  }
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  if (!bytes.length) throw new Error("Invalid key");
  return Buffer.from(bytes);
}

function generateTOTP(secret) {
  const key = base32Decode(secret);
  const counter = Math.floor(Date.now() / 1000 / 30);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return {
    code: String(binary % 1000000).padStart(6, "0"),
    secondsLeft: 30 - (Math.floor(Date.now() / 1000) % 30)
  };
}

async function handleSecret(message) {
  const chatId = message.chat.id;
  const secret = cleanSecret(message.text);

  tg("deleteMessage", { chat_id: chatId, message_id: message.message_id }).catch(() => {});

  if (!/^[A-Z2-7]{16,}$/.test(secret)) {
    const id = await robotic(chatId, "KEY SCAN FAILED", [
      ["SCANNING SECRET KEY", 40],
      ["INVALID KEY DETECTED", 100]
    ]);
    return editOrSend(chatId, id,
      `<b>❌ INVALID 2FA KEY</b>\n\n<blockquote>Check the key and send it again.\nExample: <code>JBSWY3DPEHPK3PXP</code></blockquote>`,
      mainKeyboard()
    );
  }

  const id = await robotic(chatId, "OTP ENGINE ACTIVE", [
    ["INITIALIZING SECURE ENGINE", 15],
    ["READING 2FA SECRET KEY", 38],
    ["SYNCING TIME PROTOCOL", 62],
    ["GENERATING OTP CODE", 84],
    ["VERIFYING CODE", 100]
  ]);

  try {
    const result = generateTOTP(secret);
    const text =
      `<code>[ ACCESS CODE GENERATED ]</code>\n\n` +
      `<b>${BOT_NAME}</b>\n\n` +
      `<blockquote><b>YOUR 2FA CODE</b>\n\n<code>${result.code}</code>\n\nTap the code to copy it.\nValid for <b>${result.secondsLeft} seconds</b>.</blockquote>\n\n` +
      `Send the key again anytime to generate a fresh code.`;

    return editOrSend(chatId, id, text, {
      inline_keyboard: [
        [{ text: "🔄 GENERATE AGAIN", callback_data: "generate" }],
        [{ text: "🔙 BACK", callback_data: "home" }]
      ]
    });
  } catch (e) {
    return editOrSend(chatId, id,
      `<b>❌ CODE GENERATION FAILED</b>\n\n<blockquote>That 2FA key is not correct. Check it and send it again.</blockquote>`,
      mainKeyboard()
    );
  }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(200).send(`${BOT_NAME} is running`);

  try {
    const update = req.body || {};

    if (update.callback_query) {
      const q = update.callback_query;
      const chatId = q.message.chat.id;
      const userId = q.from.id;
      const data = q.data;

      await tg("answerCallbackQuery", { callback_query_id: q.id });

      if (data === "check_join") {
        const id = await robotic(chatId, "VERIFYING ACCESS", [
          ["CHECKING channel 1", 33],
          ["CHECKING channel 2", 66],
          ["CHECKING channel 3", 100]
        ]);

        if (!(await joinedAll(userId))) {
          await editOrSend(chatId, id,
            `<b>⚠️ ACCESS DENIED</b>\n\n<blockquote>You have not joined all channels yet.\nTap <b>channel 1</b>, <b>channel 2</b> and <b>channel 3</b> to join, then press <b>I HAVE JOINED</b> again.</blockquote>`,
            joinKeyboard()
          );
          return res.status(200).json({ ok: true });
        }

        await sendHome(chatId, id);
        return res.status(200).json({ ok: true });
      }

      if (!(await joinedAll(userId))) {
        await roboticStart(chatId, userId);
        return res.status(200).json({ ok: true });
      }

      if (data === "home") {
        const id = await robotic(chatId, "RETURNING HOME", [
          ["LOADING MAIN MENU", 50],
          ["MAIN MENU READY", 100]
        ]);
        await sendHome(chatId, id);
      } else if (data === "generate") {
        const id = await robotic(chatId, "OTP ENGINE READY", [
          ["ACTIVATING KEY RECEIVER", 50],
          ["WAITING FOR SECRET KEY", 100]
        ]);
        await editOrSend(chatId, id,
          `<b>🔐 SEND YOUR 2FA SECRET KEY</b>\n\n<blockquote>Paste your secret key now.\nExample: <code>JBSWY3DPEHPK3PXP</code>\n\nYour key message will be deleted automatically for safety.</blockquote>`,
          backKeyboard()
        );
      } else if (data === "how") {
        const id = await robotic(chatId, "LOADING MANUAL", [
          ["OPENING INSTRUCTIONS", 50],
          ["INSTRUCTIONS READY", 100]
        ]);
        await editOrSend(chatId, id,
          `<b>${BOT_NAME}</b>\n\n<b>📖 HOW TO USE</b>\n\n<blockquote>1. Copy your 2FA secret key\n2. Paste it in this bot\n3. Wait for the robotic scan\n4. Tap the generated code to copy\n5. Use the code before it expires\n\nNever share your secret key with anybody.</blockquote>`,
          backKeyboard()
        );
      }

      return res.status(200).json({ ok: true });
    }

    if (update.message) {
      const message = update.message;
      const chatId = message.chat.id;
      const userId = message.from.id;
      const text = (message.text || "").trim();

      if (text.startsWith("/")) {
        await roboticStart(chatId, userId);
        return res.status(200).json({ ok: true });
      }

      if (!(await joinedAll(userId))) {
        await roboticStart(chatId, userId);
        return res.status(200).json({ ok: true });
      }

      await handleSecret(message);
      return res.status(200).json({ ok: true });
    }

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error(error);
    return res.status(200).json({ ok: true });
  }
};
