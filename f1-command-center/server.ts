import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  // --- Real-time Data Generation ---
  let standings = [
    { rank: '01', name: 'M. VERSTAPPEN', pts: 454, team: 'RED BULL' },
    { rank: '02', name: 'L. NORRIS', pts: 331, team: 'MCLAREN' },
    { rank: '03', name: 'C. LECLERC', pts: 307, team: 'FERRARI' },
    { rank: '04', name: 'O. PIASTRI', pts: 262, team: 'MCLAREN' },
    { rank: '05', name: 'C. SAINZ', pts: 244, team: 'FERRARI' },
  ];

  let deltaData = [
    { name: 'START', ver: 0, nor: 0 },
    { name: 'S1', ver: 0.1, nor: -0.05 },
    { name: 'S2', ver: -0.05, nor: 0.15 },
    { name: 'S3', ver: 0.2, nor: -0.1 },
    { name: 'FINISH', ver: 0.05, nor: 0.05 },
  ];

  setInterval(() => {
    // Simulate telemetry (Brake, Tire, Fuel, etc.)
    const telemetry = {
      tires: {
        FL: 100 + Math.floor(Math.random() * 10),
        FR: 100 + Math.floor(Math.random() * 10),
        RL: 95 + Math.floor(Math.random() * 10),
        RR: 95 + Math.floor(Math.random() * 10),
      },
      brakes: {
        front: 800 + Math.floor(Math.random() * 150),
        rear: 600 + Math.floor(Math.random() * 100),
      },
      ers: 60 + Math.floor(Math.random() * 40),
      fuel: {
        flow: (95 + Math.random() * 10).toFixed(1),
        remaining: (12 + Math.random() * 0.5).toFixed(1),
      },
      sectors: {
        s1: (28 + Math.random() * 0.5).toFixed(3),
        s2: (32 + Math.random() * 0.5).toFixed(3),
        s3: (24 + Math.random() * 0.5).toFixed(3),
      }
    };

    // Slightly fluctuate delta data
    deltaData = deltaData.map(d => ({
      ...d,
      ver: Math.max(-0.2, Math.min(0.2, d.ver + (Math.random() - 0.5) * 0.05)),
      nor: Math.max(-0.2, Math.min(0.2, d.nor + (Math.random() - 0.5) * 0.05)),
    }));

    // Occasionally update points or positions (rarely)
    if (Math.random() > 0.98) {
        const index = Math.floor(Math.random() * standings.length);
        standings[index].pts += 1;
        standings.sort((a, b) => b.pts - a.pts);
        standings.forEach((s, i) => s.rank = (i + 1).toString().padStart(2, '0'));
    }

    io.emit("telemetry_update", telemetry);
    io.emit("standings_update", standings);
    io.emit("delta_update", deltaData);
  }, 1000);

  // API routes go here
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
