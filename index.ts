import http from "http";
import { WebSocketServer, WebSocket } from "ws";

const PORT = Number(process.env.PORT) || 4000;

// ── iRacing SDK ────────────────────────────────────────────────────────────

let frameCount = 0;

function startIrsdk(broadcast: (msg: object) => void) {
  if (process.platform !== "win32") {
    console.warn("[irsdk] node-irsdk is only supported on Windows. Running in stub mode.");
    broadcast({ type: "unavailable", reason: "node-irsdk is only supported on Windows." });
    return;
  }

  let irsdk: any;
  try {
    irsdk = require("node-irsdk");
  } catch {
    const reason = "node-irsdk not installed. Run: npm install node-irsdk";
    console.error("[irsdk]", reason);
    broadcast({ type: "unavailable", reason });
    return;
  }

  console.log("[irsdk] Starting — waiting for iRacing...");
  irsdk.init({ fps: 1, sessionInfoUpdateInterval: 1 });
  const instance = irsdk.getInstance();

  instance.on("Connected", () => {
    console.log("[irsdk] iRacing connected");
    broadcast({ type: "connected" });
  });

  instance.on("Disconnected", () => {
    console.log("[irsdk] iRacing disconnected");
    broadcast({ type: "disconnected" });
  });

  instance.on("Telemetry", (data: any) => {
    broadcast({
      type: "frame",
      data: {
        _t: data.timestamp.getTime() / 1000,
        _frame: frameCount++,
        ...data.values,
      },
    });
  });

  instance.on("SessionInfo", (data: any) => {
    broadcast({ type: "session_info", data: data.data });
  });
}

// ── WebSocket server ────────────────────────────────────────────────────────

const server = http.createServer((_req, res) => {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ status: "ok", service: "telemetry-live" }));
});

const wss = new WebSocketServer({ server, path: "/live" });
const clients = new Set<WebSocket>();

function broadcast(msg: object) {
  const payload = JSON.stringify(msg);
  for (const client of clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  }
}

wss.on("connection", (ws: WebSocket) => {
  console.log(`[ws] Client connected (total: ${clients.size + 1})`);
  clients.add(ws);

  ws.on("close", () => {
    clients.delete(ws);
    console.log(`[ws] Client disconnected (total: ${clients.size})`);
  });

  ws.on("error", (err) => {
    console.error("[ws] Error:", err.message);
    clients.delete(ws);
  });
});

server.listen(PORT, () => {
  console.log(`telemetry-live running on port ${PORT}`);
  console.log(`WebSocket → ws://localhost:${PORT}/live`);
  startIrsdk(broadcast);
});
