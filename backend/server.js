require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 提供前端靜態檔
app.use(express.static(path.join(__dirname, "..")));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "home.html"));
});

// ===== 模擬資料 =====
let latestData = {
  device: "ESP32-URFC-01",
  network: "Wifi",
  sampling: 5,
  lastUpdate: "2026/03/24 10:05:30",
  voltage: 4.81,
  current: 1.23,
  temperature: 32.6,
  flow: 87.3,
  conductivity: 1.89,
  hydrogen: 279,
  history: {
    labels: ["05:20", "05:25", "05:30"],
    voltage: [4.2, 4.9, 4.3],
    current: [1.1, 1.6, 1.25],
    temperature: [31.8, 31.1, 32.6],
    flow: [84.0, 83.8, 87.3],
    hydrogen: [320, 260, 279]
  }
};

function nowString() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  return `${y}/${m}/${d} ${hh}:${mm}:${ss}`;
}

function timeLabel() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function pushWithLimit(arr, value, maxLength = 20) {
  arr.push(value);
  if (arr.length > maxLength) arr.shift();
}

// 首頁
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "home.html"));
});

// 取得最新資料
app.get("/api/urfc/latest", (req, res) => {
  res.json(latestData);
});

// 取得歷史資料
app.get("/api/urfc/history", (req, res) => {
  res.json({
    ok: true,
    history: latestData.history
  });
});

// 更新資料（給 ESP32 或測試工具用）
app.post("/api/urfc/update", (req, res) => {
  try {
    const {
      voltage,
      current,
      temperature,
      flow,
      conductivity,
      hydrogen,
      device,
      network,
      sampling
    } = req.body;

    const requiredFields = {
      voltage,
      current,
      temperature,
      flow,
      conductivity,
      hydrogen
    };

    for (const [key, value] of Object.entries(requiredFields)) {
      if (value === undefined || value === null || Number.isNaN(Number(value))) {
        return res.status(400).json({
          ok: false,
          message: `欄位 ${key} 缺少或格式錯誤`
        });
      }
    }

    latestData.device = device || latestData.device;
    latestData.network = network || latestData.network;
    latestData.sampling = sampling || latestData.sampling;
    latestData.lastUpdate = nowString();

    latestData.voltage = Number(voltage);
    latestData.current = Number(current);
    latestData.temperature = Number(temperature);
    latestData.flow = Number(flow);
    latestData.conductivity = Number(conductivity);
    latestData.hydrogen = Number(hydrogen);

    const label = timeLabel();
    pushWithLimit(latestData.history.labels, label);
    pushWithLimit(latestData.history.voltage, Number(voltage));
    pushWithLimit(latestData.history.current, Number(current));
    pushWithLimit(latestData.history.temperature, Number(temperature));
    pushWithLimit(latestData.history.flow, Number(flow));
    pushWithLimit(latestData.history.hydrogen, Number(hydrogen));

    res.json({
      ok: true,
      message: "資料更新成功",
      data: latestData
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      ok: false,
      message: "伺服器錯誤"
    });
  }
});

// 測試用：隨機更新資料
app.post("/api/urfc/mock", (req, res) => {
  function rand(base, delta, fixed = 2) {
    return Number((base + (Math.random() * 2 - 1) * delta).toFixed(fixed));
  }

  latestData.lastUpdate = nowString();
  latestData.voltage = rand(4.8, 0.4, 2);
  latestData.current = rand(1.2, 0.3, 2);
  latestData.temperature = rand(32.5, 1.2, 1);
  latestData.flow = rand(87.0, 5.0, 1);
  latestData.conductivity = rand(1.9, 0.4, 2);
  latestData.hydrogen = rand(279, 35, 0);

  const label = timeLabel();
  pushWithLimit(latestData.history.labels, label);
  pushWithLimit(latestData.history.voltage, latestData.voltage);
  pushWithLimit(latestData.history.current, latestData.current);
  pushWithLimit(latestData.history.temperature, latestData.temperature);
  pushWithLimit(latestData.history.flow, latestData.flow);
  pushWithLimit(latestData.history.hydrogen, latestData.hydrogen);

  res.json({
    ok: true,
    message: "已產生模擬資料",
    data: latestData
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});