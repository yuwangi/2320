import socket
import struct
import binascii
import json
import time
import threading
from dataclasses import dataclass, asdict
from typing import Callable, List, Optional
from loguru import logger

SEARCH_CLIENT_RECV_PORT = 35321
SEARCH_SERVER_RECV_PORT = 35320
SEARCH_MULITI_IP = "239.0.0.2"

@dataclass
class SearchDeviceInfo:
    ip: str
    model: str
    mac: str
    firmware_version: str
    chipid: str
    active_status: bool = True
    manual: bool = False

class DiscoveryService:
    def __init__(self):
        self._devices = {}
        self._lock = threading.Lock()
        self._is_scanning = False

    def get_devices(self) -> List[SearchDeviceInfo]:
        with self._lock:
            return list(self._devices.values())

    def remove_device(self, mac: str) -> bool:
        with self._lock:
            if mac in self._devices:
                del self._devices[mac]
                return True
            return False

    def add_manual_device(self, ip: str, model: str) -> SearchDeviceInfo:
        device = SearchDeviceInfo(
            ip=ip,
            model=model,
            mac=f"MANUAL-{int(time.time()*1000)}",
            firmware_version="N/A",
            chipid="MANUAL",
            manual=True
        )
        with self._lock:
            self._devices[device.mac] = device
        return device

    def scan(self, timeout: int = 2) -> List[SearchDeviceInfo]:
        if self._is_scanning:
            return self.get_devices()
        
        self._is_scanning = True
        
        # Original logic from prompt
        magic = 0x7857B189
        crc = 0
        cmd = 1
        error_code = 0
        data_len = 0
        reserved = 0

        # Create socket
        sock = None
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, socket.IPPROTO_UDP)
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            # Bind to client port
            sock.bind(('', SEARCH_CLIENT_RECV_PORT))
            sock.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 255)
            
            # Join multicast group
            mreq = struct.pack("=4sl", socket.inet_aton(SEARCH_MULITI_IP), socket.INADDR_ANY)
            sock.setsockopt(socket.IPPROTO_IP, socket.IP_ADD_MEMBERSHIP, mreq)
            sock.settimeout(1)

            # Send discovery packet
            # magic(4), crc(4), cmd(4), error_code(4), data_len(2), reserved(2)
            # pack format: !IIIIHH (Network byte order / Big Endian)
            packet = struct.pack("!IIIIHH", magic, crc, cmd, error_code, data_len, reserved)
            
            sock.sendto(packet, (SEARCH_MULITI_IP, SEARCH_SERVER_RECV_PORT))
            
            start_time = time.time()
            while time.time() - start_time < timeout:
                try:
                    data, address = sock.recvfrom(4096)
                    if len(data) < 20: continue
                    
                    magic_resp, crc_resp, cmd_resp, err_resp, dlen_resp, res_resp = struct.unpack('!IIIIHH', data[0:20])
                    
                    if magic_resp != magic or dlen_resp == 0:
                        continue
                        
                    end = 20 + dlen_resp
                    if data[end-1] == 0:
                        end -= 1
                        
                    info = json.loads(data[20:end].decode())
                    
                    chipid = info.get('cpu_id', info.get('flash_id', ''))
                    
                    device = SearchDeviceInfo(
                        ip=info["ip"],
                        model=info["model"],
                        mac=info["mac"],
                        firmware_version=info["firmware_version"],
                        chipid=chipid,
                        active_status=True
                    )
                    
                    with self._lock:
                        self._devices[device.mac] = device
                        
                except socket.timeout:
                    break
                except Exception as e:
                    logger.error(f"Error receiving discovery data: {e}")
                    break
                    
        except Exception as e:
            logger.error(f"Discovery fail: {e}")
        finally:
            if sock:
                try:
                    mreq = struct.pack("=4sl", socket.inet_aton(SEARCH_MULITI_IP), socket.INADDR_ANY)
                    sock.setsockopt(socket.IPPROTO_IP, socket.IP_DROP_MEMBERSHIP, mreq)
                    sock.close()
                except:
                    pass
            self._is_scanning = False
            
        return self.get_devices()

discovery_service = DiscoveryService()
