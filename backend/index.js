const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('ws');
const discoveryService = require('./discovery');
const pino = require('pino');
const logger = pino({
  transport: {
    target: 'pino-pretty'
  }
});

const app = express();
const port = process.env.PORT || 8207;

app.use(cors());
app.use(express.json());

// API Endpoints
app.get('/api/devices', (req, res) => {
  res.json(discoveryService.getDevices());
});

app.post('/api/scan', async (req, res) => {
  try {
    const devices = await discoveryService.scan();
    res.json({ success: true, count: devices.length, devices });
  } catch (error) {
    logger.error(`Scan failed: ${error.message}`);
    res.status(500).json({ success: false, error: '扫描失败' });
  }
});

app.delete('/api/devices/:mac', (req, res) => {
  const { mac } = req.params;
  const deleted = discoveryService.removeDevice(mac);
  if (deleted) {
    res.json({ success: true, message: '设备已移除' });
  } else {
    res.status(404).json({ success: false, error: '设备未找到' });
  }
});

// For manual addition validation demo
app.post('/api/devices/manual', (req, res) => {
  const { ip, model } = req.body;
  
  // Basic validation (Frontend uses Zod, but backend should too)
  if (!ip || !/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
    return res.status(400).json({ success: false, error: '无效的 IP 地址' });
  }

  const newDevice = {
    ip,
    model: model || 'Unknown Model',
    mac: `MANUAL-${Date.now()}`,
    firmware_version: 'N/A',
    chipid: 'MANUAL',
    lastSeen: new Date().toISOString(),
    manual: true
  };

  discoveryService.devices.set(newDevice.mac, newDevice);
  res.json({ success: true, device: newDevice });
});

const server = http.createServer(app);
const wss = new Server({ server });

wss.on('connection', (ws) => {
  logger.info('New WebSocket connection');
  
  // Send initial device list
  ws.send(JSON.stringify({ type: 'DEVICE_LIST', data: discoveryService.getDevices() }));

  ws.on('close', () => {
    logger.info('WebSocket connection closed');
  });
});

// Periodic broadcast of devices if needed
setInterval(() => {
  const payload = JSON.stringify({ type: 'DEVICE_LIST', data: discoveryService.getDevices() });
  wss.clients.forEach((client) => {
    if (client.readyState === 1) {
      client.send(payload);
    }
  });
}, 5000);

server.listen(port, () => {
  logger.info(`Backend listening at http://localhost:${port}`);
});
