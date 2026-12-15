const express = require("express");
const http = require("http");
const os = require("os");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static(__dirname + "/public"));

// 랭킹 (서버 메모리에만 저장: 서버를 끄면 사라짐)
let ranking = [];

function addScore(name, score) {
  ranking.push({ name, score, at: Date.now() });
  ranking.sort((a, b) => b.score - a.score || a.at - b.at);
  ranking = ranking.slice(0, 10);
}

io.on("connection", (socket) => {
  socket.emit("ranking", ranking);

  socket.on("submitScore", ({ name, score } = {}) => {
    const n = String(name || "익명").slice(0, 10) || "익명";
    const s = Number(score);
    // 말도 안 되는 점수는 무시 (60초 게임의 최대 점수 한도)
    if (!Number.isFinite(s) || s < 0 || s > 5000) return;
    addScore(n, Math.floor(s));
    io.emit("ranking", ranking);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`귤따기 게임 실행 중`);
  console.log(`  내 컴퓨터: http://localhost:${PORT}`);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const i of list || []) {
      if (i.family === "IPv4" && !i.internal) console.log(`  다른 사람: http://${i.address}:${PORT}`);
    }
  }
});
