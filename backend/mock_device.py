import socket
import struct
import json
import time

SEARCH_SERVER_RECV_PORT = 35320
SEARCH_MULITI_IP = "239.0.0.2"
MAGIC = 0x7857B189

def start_mock():
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    sock.bind(('', SEARCH_SERVER_RECV_PORT))

    mreq = struct.pack("=4sl", socket.inet_aton(SEARCH_MULITI_IP), socket.INADDR_ANY)
    sock.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP, mreq)

    print("✅ 模拟设备已启动，正在监听 UDP 组播 239.0.0.2:35320...")

    while True:
        try:
            data, addr = sock.recvfrom(4096)
            if len(data) >= 20:
                magic, crc, cmd, err, dlen, res = struct.unpack("!IIIIHH", data[:20])
                if magic == MAGIC and cmd == 1:
                    print(f"[{time.strftime('%H:%M:%S')}] 收到来自 {addr} 的搜索请求，正在返回模拟数据...")
                    
                    info = {
                        "ip": "192.168.1.99",
                        "model": "Mock 智能网关 V1",
                        "mac": "00:11:22:33:44:55",
                        "firmware_version": "v1.2.3",
                        "cpu_id": "MOCK-CHIP-999"
                    }
                    
                    info_bytes = json.dumps(info).encode('utf-8')
                    # Python 端解包时取 info[20:20+dlen]，并在以 0 结尾时自动忽略最后一位
                    # 我们打包时需要正确计算长度
                    data_len = len(info_bytes)
                    
                    header = struct.pack("!IIIIHH", MAGIC, 0, 1, 0, data_len, 0)
                    packet = header + info_bytes + b'\x00' # 添加结束符兼容
                    
                    sock.sendto(packet, addr)
        except Exception as e:
            print(f"Error: {e}")

if __name__ == "__main__":
    start_mock()
