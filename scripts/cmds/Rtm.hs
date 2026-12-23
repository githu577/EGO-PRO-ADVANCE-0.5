"use strict";

const { createCanvas } = require("canvas");
const fs = require("fs-extra");
const path = require("path");

const START_TIME = Date.now();

module.exports = {
  config: {
    name: "rtm",
    aliases: ["uptime"],
    version: "4.5.0",
    author: "EGO",
    countDown: 5,
    role: 0,
    shortDescription: "EGO Premium Uptime",
    category: "system",
    guide: "{p}rtm"
  },

  onStart: async function ({ api, event }) {
    const { threadID, messageID } = event;
    const cache = path.join(__dirname, "cache");
    const filePath = path.join(cache, "ego-rtm.png");
    let loading;

    try {
      await fs.ensureDir(cache);

      loading = await api.sendMessage(
        "⚡ 𝙀𝙂𝙊 𝙍𝙏𝙈\n▰▱▱▱▱▱▱▱▱▱ 20%",
        threadID
      );

      const frames = [
        "⚡ 𝙀𝙂𝙊 𝙍𝙏𝙈\n▰▰▰▰▱▱▱▱▱▱ 40%",
        "⚡ 𝙀𝙂𝙊 𝙍𝙏𝙈\n▰▰▰▰▰▰▱▱▱▱ 60%",
        "⚡ 𝙀𝙂𝙊 𝙍𝙏𝙈\n▰▰▰▰▰▰▰▰▱▱ 80%",
        "⚡ 𝙀𝙂𝙊 𝙍𝙏𝙈\n▰▰▰▰▰▰▰▰▰▰ 100%"
      ];

      for (const frame of frames) {
        await new Promise(resolve => setTimeout(resolve, 500));
        await api.editMessage(frame, loading.messageID);
      }

      const now = new Date();

      const bdTime = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      }).format(now);

      const bdDate = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Dhaka",
        day: "2-digit",
        month: "long",
        year: "numeric"
      }).format(now);

      const uptime = Math.floor((Date.now() - START_TIME) / 1000);

      const h = String(Math.floor(uptime / 3600)).padStart(2, "0");
      const m = String(Math.floor((uptime % 3600) / 60)).padStart(2, "0");
      const s = String(uptime % 60).padStart(2, "0");

      const canvas = createCanvas(1702, 630);
      const ctx = canvas.getContext("2d");

      const w = canvas.width;
      const height = canvas.height;

      // 1. Premium Background
      const bg = ctx.createLinearGradient(0, 0, w, height);
      bg.addColorStop(0, "#020611");
      bg.addColorStop(0.5, "#07172d");
      bg.addColorStop(1, "#010309");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, height);

      // 2. Ambient radial glow orbs
      drawRadialGlow(ctx, 220, 120, 340, "rgba(0, 234, 255, 0.16)");
      drawRadialGlow(ctx, 1420, 320, 320, "rgba(255, 77, 255, 0.12)");
      drawRadialGlow(ctx, 820, 250, 380, "rgba(0, 150, 255, 0.10)");

      // 3. Subtle cyber grid inside card
      drawCyberGrid(ctx, 35, 35, w - 70, height - 70, 55);

      // 4. Floating bokeh & neon particles
      drawParticles(ctx, w, height, 65);

      // 5. Diagonal light streaks / glass flare
      drawLightStreaks(ctx, w, height);

      // 6. Scanline overlay
      drawScanlines(ctx, 25, 25, w - 50, height - 50);

      // 7. Neon border + corner brackets
      ctx.save();
      ctx.strokeStyle = "#00eaff";
      ctx.lineWidth = 5;
      ctx.shadowColor = "#00dfff";
      ctx.shadowBlur = 28;
      roundRect(ctx, 20, 20, w - 40, height - 40, 35);
      ctx.stroke();
      ctx.restore();

      drawCornerBrackets(ctx, 38, 38, w - 76, height - 76, 45);

      // 8. Cute Robot pointing toward timer
      drawRobot(ctx, 1400, 140);

      // 9. Glass pill behind timer
      ctx.save();
      const pillGrad = ctx.createLinearGradient(340, 155, 1300, 345);
      pillGrad.addColorStop(0, "rgba(0, 234, 255, 0.06)");
      pillGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.04)");
      pillGrad.addColorStop(1, "rgba(255, 77, 255, 0.06)");
      ctx.fillStyle = pillGrad;
      ctx.strokeStyle = "rgba(0, 234, 255, 0.25)";
      ctx.lineWidth = 2;
      roundRect(ctx, 340, 155, 960, 170, 28);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // 10. Timer with RGB chromatic split + neon bloom
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const timerText = `${h}:${m}:${s}`;
      ctx.font = "bold 145px Arial";

      // Chromatic aberration (subtle glitch effect)
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = "#ff2a85";
      ctx.fillText(timerText, 820 - 5, 246);
      ctx.fillStyle = "#00f0ff";
      ctx.fillText(timerText, 820 + 5, 254);
      ctx.restore();

      // Main glowing timer
      ctx.save();
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "#00eaff";
      ctx.shadowBlur = 36;
      ctx.fillText(timerText, 820, 250);
      ctx.restore();

      // Labels with glowing dividers
      ctx.font = "bold 30px Arial";
      ctx.fillStyle = "#00eaff";
      ctx.shadowColor = "#00eaff";
      ctx.shadowBlur = 12;
      ctx.fillText("HOURS", 450, 360);
      ctx.fillText("MINUTE", 820, 360);
      ctx.fillText("SECOND", 1190, 360);
      ctx.shadowBlur = 0;

      // Bangladesh Time
      ctx.font = "bold 30px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.shadowColor = "rgba(0, 234, 255, 0.5)";
      ctx.shadowBlur = 10;
      ctx.fillText(`BANGLADESH TIME  ${bdTime}`, 820, 425);
      ctx.shadowBlur = 0;

      // Date
      ctx.font = "26px Arial";
      ctx.fillStyle = "#a8dfff";
      ctx.fillText(`DATE  ${bdDate}`, 820, 475);

      // Creator
      ctx.save();
      ctx.font = "italic bold 38px Arial";
      ctx.fillStyle = "#00eaff";
      ctx.shadowColor = "#ff4dff";
      ctx.shadowBlur = 22;
      ctx.fillText("Create By Ego", 820, 550);
      ctx.restore();

      // 11. Vignette frame for cinematic depth
      drawVignette(ctx, w, height);

      // Save PNG
      await new Promise((resolve, reject) => {
        const output = fs.createWriteStream(filePath);
        canvas.createPNGStream().pipe(output);
        output.on("finish", resolve);
        output.on("error", reject);
      });

      await api.unsendMessage(loading.messageID);

      await api.sendMessage(
        {
          attachment: fs.createReadStream(filePath)
        },
        threadID,
        messageID
      );

      setTimeout(() => {
        fs.remove(filePath).catch(() => {});
      }, 10000);
    } catch (error) {
      console.error(error);

      if (loading && loading.messageID) {
        api.unsendMessage(loading.messageID).catch(() => {});
      }

      api.sendMessage("❌ RTM ERROR!", threadID, messageID);
    }
  }
};

// ===== VISUAL EFFECT HELPERS =====

function drawRadialGlow(ctx, cx, cy, radius, color) {
  ctx.save();
  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
  grad.addColorStop(0, color);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCyberGrid(ctx, x, y, w, h, step) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 28);
  ctx.clip();

  ctx.strokeStyle = "rgba(0, 234, 255, 0.06)";
  ctx.lineWidth = 1;

  for (let gx = x; gx <= x + w; gx += step) {
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }

  for (let gy = y; gy <= y + h; gy += step) {
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x + w, gy);
    ctx.stroke();
  }

  ctx.restore();
}

function drawParticles(ctx, w, h, count) {
  ctx.save();
  // Deterministic-feeling pseudo-random spread so layout stays crisp
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const px = 45 + rand() * (w - 90);
    const py = 45 + rand() * (h - 90);
    const r = 1.5 + rand() * 4.5;
    const alpha = 0.15 + rand() * 0.55;
    const isPink = rand() > 0.78;

    ctx.fillStyle = isPink
      ? `rgba(255, 77, 255, ${alpha})`
      : `rgba(0, 234, 255, ${alpha})`;
    ctx.shadowColor = isPink ? "#ff4dff" : "#00eaff";
    ctx.shadowBlur = r * 3;

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLightStreaks(ctx, w, h) {
  ctx.save();
  const streaks = [
    { x1: 60, y1: 560, x2: 520, y2: 60, color: "rgba(0, 234, 255, 0.12)", lw: 3 },
    { x1: 1180, y1: 580, x2: 1640, y2: 80, color: "rgba(255, 77, 255, 0.10)", lw: 4 },
    { x1: 540, y1: 45, x2: 960, y2: 590, color: "rgba(255, 255, 255, 0.04)", lw: 18 }
  ];

  for (const st of streaks) {
    const grad = ctx.createLinearGradient(st.x1, st.y1, st.x2, st.y2);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.5, st.color);
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = st.lw;
    ctx.beginPath();
    ctx.moveTo(st.x1, st.y1);
    ctx.lineTo(st.x2, st.y2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawScanlines(ctx, x, y, w, h) {
  ctx.save();
  roundRect(ctx, x, y, w, h, 28);
  ctx.clip();
  ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
  for (let sy = y; sy < y + h; sy += 6) {
    ctx.fillRect(x, sy, w, 2);
  }
  ctx.restore();
}

function drawCornerBrackets(ctx, x, y, w, h, len) {
  ctx.save();
  ctx.strokeStyle = "#ff4dff";
  ctx.lineWidth = 5;
  ctx.shadowColor = "#ff4dff";
  ctx.shadowBlur = 14;

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  ctx.stroke();

  // Top-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.stroke();

  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(x, y + h - len);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x + len, y + h);
  ctx.stroke();

  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();

  ctx.restore();
}

function drawVignette(ctx, w, h) {
  ctx.save();
  const grad = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.35,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.72
  );
  grad.addColorStop(0, "rgba(0,0,0,0)");
  grad.addColorStop(1, "rgba(0,0,0,0.45)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// Cute Robot Pointing at Timer
function drawRobot(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);

  // Aura behind robot
  drawRadialGlow(ctx, 20, 140, 220, "rgba(0, 234, 255, 0.22)");

  // Antenna
  ctx.strokeStyle = "#00eaff";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -35);
  ctx.stroke();

  ctx.fillStyle = "#ff4dff";
  ctx.shadowColor = "#ff4dff";
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(0, -45, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Head
  ctx.fillStyle = "#102a45";
  ctx.strokeStyle = "#00eaff";
  ctx.lineWidth = 7;
  roundRect(ctx, -100, 0, 200, 145, 35);
  ctx.fill();
  ctx.stroke();

  // Face
  ctx.fillStyle = "#020914";
  roundRect(ctx, -80, 20, 160, 105, 25);
  ctx.fill();

  // Eyes
  ctx.fillStyle = "#00eaff";
  ctx.shadowColor = "#00eaff";
  ctx.shadowBlur = 24;
  ctx.beginPath();
  ctx.arc(-40, 65, 17, 0, Math.PI * 2);
  ctx.arc(40, 65, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Cute smile
  ctx.strokeStyle = "#ff5cff";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(0, 80, 25, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Body
  ctx.fillStyle = "#102a45";
  ctx.strokeStyle = "#00eaff";
  ctx.lineWidth = 7;
  roundRect(ctx, -75, 165, 150, 125, 25);
  ctx.fill();
  ctx.stroke();

  // Body light
  ctx.fillStyle = "#ff4dff";
  ctx.shadowColor = "#ff4dff";
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, 220, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Left arm
  ctx.strokeStyle = "#00eaff";
  ctx.lineWidth = 16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-75, 190);
  ctx.lineTo(-105, 245);
  ctx.stroke();

  // RIGHT ARM POINTING LEFT TOWARD TIMER
  ctx.strokeStyle = "#00eaff";
  ctx.shadowColor = "#00eaff";
  ctx.shadowBlur = 14;
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(75, 190);
  ctx.lineTo(115, 150);
  ctx.lineTo(200, 150);
  ctx.stroke();

  // Pointing finger
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(200, 150);
  ctx.lineTo(240, 150);
  ctx.stroke();

  // Finger tip glow
  ctx.fillStyle = "#00eaff";
  ctx.beginPath();
  ctx.arc(240, 150, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  // Feet
  ctx.fillStyle = "#00dfff";
  roundRect(ctx, -65, 290, 50, 20, 10);
  ctx.fill();
  roundRect(ctx, 15, 290, 50, 20, 10);
  ctx.fill();

  ctx.restore();
}

// Rounded Rectangle
function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}
