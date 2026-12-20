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

async function setMenu() {
  return tg("setMyCommands", {
    commands: [
      { command: "start", description: "Start bot" },
      { command: "generate", description: "Generate 2FA code" },
      { command: "howtouse", description: "How to use" }
    ]
  });
}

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

// Edit SAME message box. Only send new if no messageId.
async function show(chatId, messageId, text, keyboard) {
  if (messageId) {
    const res = await tg("editMessageText", {
      chat_id: chatId,
      message_id: messageId,
      text,
      parse_mode: "HTML",
      reply_markup: keyboard
    });
    if (res.ok) return messageId;
  }
  const sent = await tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_markup: keyboard
  });
  return sent.result && sent.result.message_id;
}

// Robotic motion inside SAME message box
async function robotic(chatId, messageId, title, frames) {
  let id = messageId;

  for (const [label, percent] of frames) {
    await tg("sendChatAction", { chat_id: chatId, action: "typing" });
    id = await show(
      chatId,
      id,
      `<code>[ ${title} ]</code>\n\n<b>🤖 ${label}</b>\n<code>${bar(percent)} ${percent}%</code>`,
      { inline_keyboard: [] }
    );
    await sleep(380);
  }

  return id;
}

async function sendJoin(chatId, messageId) {
  return show(chatId, messageId,
    `<b>${BOT_NAME}</b>\n${BOT_USERNAME}\n\n` +
    `<blockquote><b>🔒 ACCESS LOCKED</b>\nTap <b>channel 1</b>, <b>channel 2</b> and <b>channel 3</b> to join.\nAfter joining all, press <b>I HAVE JOINED</b>.</blockquote>`,
    joinKeyboard()
  );
}

async function sendHome(chatId, messageId) {
  return show(chatId, messageId,
    `<b>${BOT_NAME}</b>\n\n` +
    `<blockquote>Send your 2FA secret key and get your 6-digit code instantly.\n\nFast. Secure. Automatic.</blockquote>\n\n` +
    `Press <b>GENERATE 2FA CODE</b> or just paste your secret key here.`,
    mainKeyboard()
  );
}

async function sendGenerate(chatId, messageId) {
  return show(chatId, messageId,
    `<b>🔐 SEND YOUR 2FA SECRET KEY</b>\n\n` +
    `<blockquote>Paste your secret key now.\nExample: <code>JBSWY3DPEHPK3PXP</code>\n\nYour key message will be deleted automatically for safety.</blockquote>`,
    backKeyboard()
  );
}

async function sendHow(chatId, messageId) {
  return show(chatId, messageId,
    `<b>${BOT_NAME}</b>\n\n<b>📖 HOW TO USE</b>\n\n` +
    `<blockquote>1. Copy your 2FA secret key\n2. Paste it in this bot\n3. Wait for the robotic scan\n4. Tap the big OTP code to copy\n5. Use the code before it expires\n\nNever share your secret key with anybody.</blockquote>`,
    backKeyboard()
  );
}

async function roboticStart(chatId, userId, messageId) {
  const id = await robotic(chatId, messageId, "SYSTEM BOOTING", [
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
    const id = await robotic(chatId, null, "KEY SCAN FAILED", [
      ["SCANNING SECRET KEY", 40],
      ["INVALID KEY DETECTED", 100]
    ]);
    return show(chatId, id,
      `<b>❌ INVALID 2FA KEY</b>\n\n<blockquote>Check the key and send it again.\nExample: <code>JBSWY3DPEHPK3PXP</code></blockquote>`,
      mainKeyboard()
    );
  }

  const id = await robotic(chatId, null, "OTP ENGINE ACTIVE", [
    ["INITIALIZING SECURE ENGINE", 15],
    ["READING 2FA SECRET KEY", 38],
    ["SYNCING TIME PROTOCOL", 62],
    ["GENERATING OTP CODE", 84],
    ["VERIFYING CODE", 100]
  ]);

  try {
    const result = generateTOTP(secret);
    const bigCode = result.code.split("").join(" ");

    // OTP is OUTSIDE quote, in its own big section, tap to copy
    const text =
      `<b>${BOT_NAME}</b>\n\n` +
      `<blockquote><b>✅ ACCESS CODE GENERATED</b>\nTap the big code below to copy it.\nValid for <b>${result.secondsLeft} seconds</b>.\nNever share your secret key.</blockquote>\n\n` +
      `━━━━━━━━━━━━━━\n` +
      `<b>YOUR OTP CODE</b>\n\n` +
      `<code>${bigCode}</code>\n\n` +
      `<code>${result.code}</code>\n` +
      `━━━━━━━━━━━━━━\n\n` +
      `Send the key again anytime to generate a fresh code.`;

    return show(chatId, id, text, {
      inline_keyboard: [
        [{ text: "🔄 GENERATE AGAIN", callback_data: "generate" }],
        [{ text: "🔙 BACK", callback_data: "home" }]
      ]
    });
  } catch (e) {
    return show(chatId, id,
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
      const messageId = q.message.message_id;
      const userId = q.from.id;
      const data = q.data;

      await tg("answerCallbackQuery", { callback_query_id: q.id });

      if (data === "check_join") {
        const id = await robotic(chatId, messageId, "VERIFYING ACCESS", [
          ["CHECKING channel 1", 33],
          ["CHECKING channel 2", 66],
          ["CHECKING channel 3", 100]
        ]);

        if (!(await joinedAll(userId))) {
          await show(chatId, id,
            `<b>⚠️ ACCESS DENIED</b>\n\n<blockquote>You have not joined all channels yet.\nTap <b>channel 1</b>, <b>channel 2</b> and <b>channel 3</b> to join, then press <b>I HAVE JOINED</b> again.</blockquote>`,
            joinKeyboard()
          );
          return res.status(200).json({ ok: true });
        }

        await sendHome(chatId, id);
        return res.status(200).json({ ok: true });
      }

      if (!(await joinedAll(userId))) {
        await roboticStart(chatId, userId, messageId);
        return res.status(200).json({ ok: true });
      }

      if (data === "home") {
        const id = await robotic(chatId, messageId, "RETURNING HOME", [
          ["LOADING MAIN MENU", 50],
          ["MAIN MENU READY", 100]
        ]);
        await sendHome(chatId, id);
      } else if (data === "generate") {
        const id = await robotic(chatId, messageId, "OTP ENGINE READY", [
          ["ACTIVATING KEY RECEIVER", 50],
          ["WAITING FOR SECRET KEY", 100]
        ]);
        await sendGenerate(chatId, id);
      } else if (data === "how") {
        const id = await robotic(chatId, messageId, "LOADING MANUAL", [
          ["OPENING INSTRUCTIONS", 50],
          ["INSTRUCTIONS READY", 100]
        ]);
        await sendHow(chatId, id);
      }

      return res.status(200).json({ ok: true });
    }

    if (update.message) {
      const message = update.message;
      const chatId = message.chat.id;
      const userId = message.from.id;
      const text = (message.text || "").trim().toLowerCase();

      if (text.startsWith("/start")) {
        await setMenu();
        await roboticStart(chatId, userId, null);
        return res.status(200).json({ ok: true });
      }

      if (!(await joinedAll(userId))) {
        await roboticStart(chatId, userId, null);
        return res.status(200).json({ ok: true });
      }

      if (text.startsWith("/generate")) {
        const id = await robotic(chatId, null, "OTP ENGINE READY", [
          ["ACTIVATING KEY RECEIVER", 50],
          ["WAITING FOR SECRET KEY", 100]
        ]);
        await sendGenerate(chatId, id);
        return res.status(200).json({ ok: true });
      }

      if (text.startsWith("/howtouse") || text.startsWith("/help")) {
        const id = await robotic(chatId, null, "LOADING MANUAL", [
          ["OPENING INSTRUCTIONS", 50],
          ["INSTRUCTIONS READY", 100]
        ]);
        await sendHow(chatId, id);
        return res.status(200).json({ ok: true });
      }

      if (text.startsWith("/")) {
        await roboticStart(chatId, userId, null);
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
