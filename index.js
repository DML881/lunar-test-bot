const {
  default: makeWASocket,
  useMultiFileAuthState,
  DisconnectReason
} = require('@whiskeysockets/baileys');
const P = require('pino');

const PHONE_NUMBER = '201002707721';

const characters = [
  'ايرين',
  'ليفاي',
  'غوجو',
  'سوكونا',
  'كيرا',
  'إل',
  'تانجيرو',
  'نيزوكو'
];

const activeGames = new Map();

function formatSpaced(word) {
  return [...word].join(' ');
}

function getMessageText(msg) {
  const m = msg.message;
  if (!m) return '';
  if (m.conversation) return m.conversation.trim();
  if (m.extendedTextMessage && m.extendedTextMessage.text) {
    return m.extendedTextMessage.text.trim();
  }
  return '';
}

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth_info');

  const sock = makeWASocket({
    logger: P({ level: 'silent' }),
    auth: state
  });

  if (!sock.authState.creds.registered) {
    setTimeout(async () => {
      try {
        const cleanNumber = PHONE_NUMBER.replace(/[^0-9]/g, '');
        const code = await sock.requestPairingCode(cleanNumber);
        console.log('PAIRING CODE:', code);
      } catch (err) {
        console.log('PAIRING ERROR:', err);
      }
    }, 3000);
  }

  sock.ev.on('creds.update', saveCreds);

  sock.ev.on('connection.update', (update) => {
    const { connection, lastDisconnect } = update;

    if (connection === 'close') {
      const code = lastDisconnect?.error?.output?.statusCode;
      const shouldReconnect = code !== DisconnectReason.loggedOut;
      if (shouldReconnect) {
        startBot();
      }
    } else if (connection === 'open') {
      console.log('CONNECTED');
    }
  });

  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return;
    const msg = messages[0];
    if (!msg || !msg.message || msg.key.fromMe) return;

    const chatId = msg.key.remoteJid;
    const text = getMessageText(msg);
    if (!text) return;

    if (activeGames.has(chatId)) {
      const targetWord = activeGames.get(chatId);
      const expectedAnswer = formatSpaced(targetWord);
      if (text === expectedAnswer) {
        activeGames.delete(chatId);
        await sock.sendMessage(chatId, { text: '*مبروك فزت في الجولة*' }, { quoted: msg });
        return;
      }
    }

    if (text === '.بوت') {
      await sock.sendMessage(
        chatId,
        { text: '*مرحبا انا هنا انا هو البوت المبدئي للتجربة شكرا لك*' },
        { quoted: msg }
      );
      return;
    }

    if (text === '.منيو') {
      const menuText = ['*الاوامر*', '*.بوت*', '*.منيو*', '*.تفكيك*'].join('\n');
      await sock.sendMessage(chatId, { text: menuText }, { quoted: msg });
      return;
    }

    if (text === '.تفكيك') {
      const chosen = characters[Math.floor(Math.random() * characters.length)];
      activeGames.set(chatId, chosen);
      const promptText = ['*فكك الكلمة*', `*${chosen}*`].join('\n');
      await sock.sendMessage(chatId, { text: promptText }, { quoted: msg });
    }
  });
}

startBot();
