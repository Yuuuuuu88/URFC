require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 提供前端檔案
app.use(express.static(path.join(__dirname, "..")));

// 最新資料：一開始先空的
let latestData = null;

// 首頁
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "home.html"));
});

// 取得最新資料
app.get("/api/urfc/latest", (req, res) => {
  if (!latestData) {
    return res.status(404).json({
      ok: false,
      message: "尚未收到 Arduino 資料"
    });
  }

  res.json({
    ok: true,
    data: latestData
  });
});

// Arduino / ESP32 上傳資料
app.post("/api/urfc/update", (req, res) => {
  try {
    const {
      device,
      network,
      sampling,
      voltage,
      current,
      temperature,
      flow,
      conductivity,
      hydrogen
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

    const now = new Date();
    const timeString = now.toLocaleString("zh-TW", { hour12: false });
    const label = now.toLocaleTimeString("zh-TW", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    });

    if (!latestData) {
      latestData = {
        device: device || "ESP32-URFC-01",
        network: network || "Wifi",
        sampling: sampling || 5,
        lastUpdate: timeString,
        voltage: Number(voltage),
        current: Number(current),
        temperature: Number(temperature),
        flow: Number(flow),
        conductivity: Number(conductivity),
        hydrogen: Number(hydrogen),
        history: {
          labels: [label],
          voltage: [Number(voltage)],
          current: [Number(current)],
          temperature: [Number(temperature)],
          flow: [Number(flow)],
          hydrogen: [Number(hydrogen)]
        }
      };
    } else {
      latestData.device = device || latestData.device;
      latestData.network = network || latestData.network;
      latestData.sampling = sampling || latestData.sampling;
      latestData.lastUpdate = timeString;
      latestData.voltage = Number(voltage);
      latestData.current = Number(current);
      latestData.temperature = Number(temperature);
      latestData.flow = Number(flow);
      latestData.conductivity = Number(conductivity);
      latestData.hydrogen = Number(hydrogen);

      latestData.history.labels.push(label);
      latestData.history.voltage.push(Number(voltage));
      latestData.history.current.push(Number(current));
      latestData.history.temperature.push(Number(temperature));
      latestData.history.flow.push(Number(flow));
      latestData.history.hydrogen.push(Number(hydrogen));

      const maxLength = 20;
      for (const key of Object.keys(latestData.history)) {
        if (latestData.history[key].length > maxLength) {
          latestData.history[key].shift();
        }
      }
    }

    res.json({
      ok: true,
      message: "資料接收成功",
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

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});