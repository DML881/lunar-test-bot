here
const express = require('express');

const app = express();

const PORT = Number(process.env.SCREEN_PORT || 3000);

let server = null;

// ================= SCREEN PAGE =================

const SCREEN_HTML = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Lunar Screen</title>

  <style>
    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      justify-content: center;
      align-items: center;
      background: #087cff;
      font-family: Arial, sans-serif;
    }

    button {
      background: #050505;
      color: #168cff;
      border: 2px solid #050505;
      border-radius: 14px;
      padding: 19px 45px;
      font-size: 23px;
      font-weight: bold;
      cursor: pointer;
      transition: background 0.2s, color 0.2s;
    }

    button:active {
      transform: scale(0.96);
    }
  </style>
</head>

<body>
  <button id="testButton">اضغط وجرب</button>

  <script>
    const button = document.getElementById('testButton');

    button.addEventListener('click', () => {
      const randomColor = '#' +
        Math.floor(Math.random() * 16777215)
          .toString(16)
          .padStart(6, '0');

      button.style.backgroundColor = randomColor;
    });
  </script>
</body>
</html>`;

// ================= START SCREEN SERVER =================

function startScreenServer() {
  if (server) {
    return server;
  }

  app.get('/', (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(SCREEN_HTML);
  });

  app.get('/health', (req, res) => {
    res.json({
      status: 'online',
      service: 'Lunar Screen'
    });
  });

  server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[LUNAR SCREEN] Server running on port ${PORT}`);
  });

  server.on('error', (error) => {
    console.error('[LUNAR SCREEN ERROR]', error);
  });

  return server;
}

// ================= SCREEN COMMAND =================

async function handleScreenCommand({
  sock,
  chatId,
  msg,
  text,
  safeSend,
  reactWithEmoji
}) {
  if (String(text || '').trim() !== '.تجربة شاشة') {
    return false;
  }

  try {
    if (typeof reactWithEmoji === 'function') {
      await reactWithEmoji(sock, chatId, msg, '🌙');
    }

    const publicUrl = String(
      process.env.SCREEN_PUBLIC_URL || ''
    ).trim();

    if (!publicUrl) {
      await safeSend(
        sock,
        chatId,
        {
          text: '🌙 رابط الشاشة غير مضبوط حاليًا.'
        },
        msg
      );

      return true;
    }

    await safeSend(
      sock,
      chatId,
      {
        text:
          '*🌙 شاشة تجربة Lunar 🌙*\n\n' +
          'اضغط على الرابط لفتح الشاشة وتجربتها:\n' +
          publicUrl
      },
      msg
    );

    return true;

  } catch (error) {
    console.error('[LUNAR SCREEN COMMAND ERROR]', error);
    return true;
  }
}

// ================= EXPORTS =================

module.exports = {
  startScreenServer,
  handleScreenCommand
};
