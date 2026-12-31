import crypto from "crypto";

const TOKEN = process.env.BOT_TOKEN;
const API = "https://api.telegram.org/bot" + TOKEN;
export const maxDuration = 60;

const CHANNELS = [
  { name: "𝖩𝗈𝗂𝗇 𝟣", username: "@Homeofsocialexclusivetools", url: "https://t.me/Homeofsocialexclusivetools" },
  { name: "𝖩𝗈𝗂𝗇 𝟤", username: "@homeofsocialbackup", url: "https://t.me/homeofsocialbackup" },
  { name: "𝖩𝗈𝗂𝗇 𝟥", username: "@anointedhubbots", url: "https://t.me/anointedhubbots" }
];

const ICONS = {
  verify: "6267225207560214192",
  home: "6264777724741556322",
  help: "6282730730988508620",
  channel: "6267129592998270736",
  another: "6267229004311303657"
};

function B(text, data, style, icon) {
  const b = { text: text, callback_data: data, style: style };
  if (ICONS[icon]) b.icon_custom_emoji_id = ICONS[icon];
  return b;
}
function BU(text, url, style, icon) {
  const b = { text: text, url: url, style: style };
  if (ICONS[icon]) b.icon_custom_emoji_id = ICONS[icon];
  return b;
}
function BCOPY(text, copyText, style, icon) {
  const b = { text: text, copy_text: { text: copyText }, style: style };
  if (ICONS[icon]) b.icon_custom_emoji_id = ICONS[icon];
  return b;
}

const userState = new Map();
const userSecret = new Map();

async function tg(method, body) {
  try {
    const r = await fetch(API + "/" + method, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    return await r.json();
  } catch (e) {
    return { ok: false, description: e.message };
  }
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function show(chatId, msgId, text, buttons) {
  const body = { chat_id: chatId, text: text, parse_mode: "HTML", reply_markup: buttons };
  if (msgId) {
    body.message_id = msgId;
    const r = await tg("editMessageText", body);
    if (r.ok) return r;
  }
  return tg("sendMessage", body);
}

async function isJoined(userId) {
  for (const ch of CHANNELS) {
    const r = await tg("getChatMember", { chat_id: ch.username, user_id: userId });
    if (!r.ok) return false;
    const status = r.result && r.result.status;
    if (status === "left" || status === "kicked") return false;
  }
  return true;
}

async function forceJoin(chatId, msgId, name) {
  return show(chatId, msgId,
    "𝗛𝗢𝗠𝗘 𝗢𝗙 𝗦𝗢𝗖𝗜𝗔𝗟𝗦 𝟮𝗙𝗔\n\n" +
    "Hello <b>" + esc(name) + "</b>, welcome here.\n\n" +
    "<blockquote>Join all the channels below first, then press Verify to start using this bot.</blockquote>",
    { inline_keyboard: [
      [BU(CHANNELS[0].name, CHANNELS[0].url, "primary", "channel"),
       BU(CHANNELS[1].name, CHANNELS[1].url, "primary", "channel")],
      [BU(CHANNELS[2].name, CHANNELS[2].url, "primary", "channel"),
       B("𝖵𝖾𝗋𝗂𝖿𝗒", "verify", "success", "verify")]
    ]});
}

const HOME = {
  inline_keyboard: [
    [B("𝖦𝖾𝗇𝖾𝗋𝖺𝗍𝖾", "generate", "success", "verify"),
     B("𝖧𝗈𝗐 𝖳𝗈 𝖴𝗌𝖾", "how", "primary", "help")]
  ]
};

function homeText(name) {
  return "𝗛𝗢𝗠𝗘 𝗢𝗙 𝗦𝗢𝗖𝗜𝗔𝗟𝗦 𝟮𝗙𝗔\n\n" +
    "Hello <b>" + esc(name) + "</b>, welcome here.\n\n" +
    "<blockquote>Generate your 2FA code fast and safe. Paste your secret key, get your 6-digit code to copy.</blockquote>\n\n" +
    "Choose wetin you wan do now:";
}

function base32Decode(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = secret.toUpperCase().replace(/[\s=-]/g, "");
  let bits = "";
  for (const ch of clean) {
    const val = alphabet.indexOf(ch);
    if (val === -1) throw new Error("bad secret");
    bits += val.toString(2).padStart(5, "0");
  }
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function makeCode(secret) {
  const key = base32Decode(secret);
  const counter = Math.floor(Date.now() / 30000);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hash = crypto.createHmac("sha1", key).update(buf).digest();
  const offset = hash[hash.length - 1] & 0x0f;
  const binary =
    ((hash[offset] & 0x7f) << 24) |
    ((hash[offset + 1] & 0xff) << 16) |
    ((hash[offset + 2] & 0xff) << 8) |
    (hash[offset + 3] & 0xff);
  const code = String(binary % 1000000).padStart(6, "0");
  const remain = 30 - Math.floor((Date.now() / 1000) % 30);
  return { code: code, remain: remain };
}

function extractSecret(text) {
  const t = text.trim();
  if (t.toLowerCase().startsWith("otpauth://")) {
    try {
      const url = new URL(t);
      return url.searchParams.get("secret") || "";
    } catch (e) {
      return "";
    }
  }
  return t.replace(/\s+/g, "");
}

async function sendCode(chatId, msgId, secret) {
  try {
    const r = makeCode(secret);
    userSecret.set(chatId, secret);
    await show(chatId, msgId,
      "𝗬𝗼𝘂𝗿 𝟮𝗙𝗔 𝗖𝗼𝗱𝗲 𝗜𝘀 𝗥𝗲𝗮𝗱𝘆\n\n" +
      "<blockquote>Tap the code below to copy it, or press Copy Code button. Code go change in " + r.remain + " seconds.</blockquote>\n\n" +
      "<code>" + r.code + "</code>",
      { inline_keyboard: [
        [BCOPY("𝖢𝗈𝗉𝗒 𝖢𝗈𝖽𝖾", r.code, "success", "verify"),
         B("𝖭𝖾𝗐 𝖢𝗈𝖽𝖾", "refresh", "primary", "another")],
        [B("𝖠𝗇𝗈𝗍𝗁𝖾𝗋", "generate", "primary", "verify"),
         B("𝖧𝗈𝗆𝖾", "home", "danger", "home")]
      ]});
  } catch (e) {
    await show(chatId, msgId,
      "<blockquote>Secret key no correct. Check am well well, then send am again make bot generate code.</blockquote>",
      { inline_keyboard: [
        [B("𝖳𝗋𝗒 𝖠𝗀𝖺𝗂𝗇", "generate", "success", "another"),
         B("𝖧𝗈𝗆𝖾", "home", "danger", "home")]
      ]});
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(200).send("2FA Bot running");
  const u = req.body || {};
  try {
    if (u.message) {
      const m = u.message;
      const chatId = m.chat.id;
      const userId = m.from.id;
      const name = (m.from && m.from.first_name) || "friend";
      const raw = (m.text || "").trim();
      const premium = (m.entities || []).filter(function (e) { return e.type === "custom_emoji"; });

      if (premium.length) {
        await tg("sendMessage", { chat_id: chatId,
          text: "Premium Icon ID:\n" + premium.map(function (e) { return e.custom_emoji_id; }).join("\n") });
      } else if (userState.get(chatId) === "secret") {
        userState.set(chatId, "");
        await tg("deleteMessage", { chat_id: chatId, message_id: m.message_id });
        await sendCode(chatId, null, extractSecret(raw));
      } else if (!(await isJoined(userId))) {
        await forceJoin(chatId, null, name);
      } else {
        userState.set(chatId, "");
        await show(chatId, null, homeText(name), HOME);
      }
    }

    if (u.callback_query) {
      const q = u.callback_query;
      const chatId = q.message.chat.id;
      const msgId = q.message.message_id;
      const userId = q.from.id;
      const name = (q.from && q.from.first_name) || "friend";
      const data = q.data;
      await tg("answerCallbackQuery", { callback_query_id: q.id });

      if (data === "verify") {
        if (await isJoined(userId)) {
          await show(chatId, msgId, homeText(name), HOME);
        } else {
          await tg("answerCallbackQuery", {
            callback_query_id: q.id,
            text: "Join all channels first.",
            show_alert: true
          });
          await forceJoin(chatId, msgId, name);
        }
      } else if (!(await isJoined(userId))) {
        await forceJoin(chatId, msgId, name);
      } else if (data === "home") {
        userState.set(chatId, "");
        await show(chatId, msgId, homeText(name), HOME);
      } else if (data === "generate") {
        userState.set(chatId, "secret");
        await show(chatId, msgId,
          "𝗚𝗲𝗻𝗲𝗿𝗮𝘁𝗲 𝗬𝗼𝘂𝗿 𝟮𝗙𝗔 𝗖𝗼𝗱𝗲\n\n" +
          "<blockquote>Send your secret key now. Example: JBSWY3DPEHPK3PXP. Bot go delete your secret message after.</blockquote>",
          { inline_keyboard: [
            [B("𝖢𝖺𝗇𝖼𝖾𝗅", "home", "danger", "home"),
             B("𝖧𝗈𝗐 𝖳𝗈 𝖴𝗌𝖾", "how", "primary", "help")]
          ]});
      } else if (data === "refresh") {
        const secret = userSecret.get(chatId);
        if (secret) {
          await sendCode(chatId, msgId, secret);
        } else {
          userState.set(chatId, "secret");
          await show(chatId, msgId,
            "<blockquote>Send your secret key again make bot generate new code for you sharp sharp.</blockquote>",
            { inline_keyboard: [
              [B("𝖢𝖺𝗇𝖼𝖾𝗅", "home", "danger", "home"),
               B("𝖧𝗈𝗐 𝖳𝗈 𝖴𝗌𝖾", "how", "primary", "help")]
            ]});
        }
      } else if (data === "how") {
        await show(chatId, msgId,
          "𝗛𝗼𝘄 𝗧𝗼 𝗨𝘀𝗲 𝗧𝗵𝗶𝘀 𝗕𝗼𝘁\n\n" +
          "<blockquote>1. Press Generate button. 2. Paste your secret key. 3. Press Copy Code. 4. Use am before e expire. No share secret key.</blockquote>",
          { inline_keyboard: [
            [B("𝖦𝖾𝗇𝖾𝗋𝖺𝗍𝖾", "generate", "success", "verify"),
             B("𝖧𝗈𝗆𝖾", "home", "danger", "home")]
          ]});
      }
    }
  } catch (e) {
    console.error(e);
  }
  return res.status(200).json({ ok: true });
}
