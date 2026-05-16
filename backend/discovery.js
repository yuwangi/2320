const dgram = require('dgram');
const pino = require('pino');
const logger = pino({
  transport: {
    target: 'pino-pretty'
  }
});

const SEARCH_CLIENT_RECV_PORT = 35321;
const SEARCH_SERVER_RECV_PORT = 35320;
const SEARCH_MULITI_IP = "239.0.0.2";

const MAGIC = 0x7857B189;

class DiscoveryService {
  constructor() {
    this.devices = new Map();
    this.isScanning = false;
  }

  async scan(timeoutMs = 2000) {
    if (this.isScanning) return Array.from(this.devices.values());
    this.isScanning = true;
    this.devices.clear();

    return new Promise((resolve) => {
      const client = dgram.createSocket({ type: 'udp4', reuseAddr: true });

      client.on('error', (err) => {
        logger.error(`Discovery client error: ${err.message}`);
        client.close();
        this.isScanning = false;
        resolve(Array.from(this.devices.values()));
      });

      client.on('message', (msg, rinfo) => {
        try {
          if (msg.length < 20) return;

          const magic = msg.readUint32BE(0);
          const crc = msg.readUint32BE(4);
          const cmd = msg.readUint32BE(8);
          const error_code = msg.readUint32BE(12);
          const data_len = msg.readUint16BE(16);
          const reserved = msg.readUint16BE(18);

          if (magic !== MAGIC) return;
          if (data_len === 0) return;

          let dataStr = msg.slice(20, 20 + data_len).toString();
          // Remove null terminator if present
          if (dataStr.endsWith('\0')) {
              dataStr = dataStr.slice(0, -1);
          }

          const info = JSON.parse(dataStr);
          const deviceInfo = {
            ip: info.ip,
            model: info.model,
            mac: info.mac,
            firmware_version: info.firmware_version,
            chipid: info.cpu_id || info.flash_id || "",
            lastSeen: new Date().toISOString()
          };

          this.devices.set(deviceInfo.mac, deviceInfo);
          logger.info(`Discovered device: ${deviceInfo.ip} (${deviceInfo.model})`);
        } catch (e) {
          logger.error(`Failed to parse discovery response: ${e.message}`);
        }
      });

      client.bind(SEARCH_CLIENT_RECV_PORT, () => {
        client.addMembership(SEARCH_MULITI_IP);
        
        // Construct discovery packet
        // magic(4), crc(4), cmd(4), error_code(4), data_len(2), reserved(2)
        const buf = Buffer.alloc(20);
        buf.writeUInt32BE(MAGIC, 0);
        buf.writeUInt32BE(0, 4); // CRC placeholder
        buf.writeUInt32BE(1, 8); // CMD = 1
        buf.writeUInt32BE(0, 12); // Error 0
        buf.writeUInt16BE(0, 16); // Data Len 0
        buf.writeUInt16BE(0, 18); // Reserved 0

        // In a real implementation we might need to calculate CRC32 here if the server validates it
        // The python code used binascii.crc32 on the little-endian version but sent big-endian
        
        client.send(buf, SEARCH_SERVER_RECV_PORT, SEARCH_MULITI_IP, (err) => {
          if (err) {
            logger.error(`Failed to send discovery packet: ${err.message}`);
          }
        });
      });

      setTimeout(() => {
        client.close();
        this.isScanning = false;
        resolve(Array.from(this.devices.values()));
      }, timeoutMs);
    });
  }

  getDevices() {
    return Array.from(this.devices.values());
  }

  removeDevice(mac) {
    return this.devices.delete(mac);
  }
}

module.exports = new DiscoveryService();
