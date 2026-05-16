[使用Electron生成一个设备发现工具，设备发现的python示例代码如下：import socket 
from loguru import logger 
import struct 
import binascii 
import json 
import time 
import threading 
from dataclasses import dataclass 
from typing import Callable 
from src.modules.config import config 
from concurrent.futures import ThreadPoolExecutor 
from src.modules.util import ping_ip_port 

SEARCH_CLIENT_RECV_PORT = 35321 
SEARCH_SERVER_RECV_PORT = 35320 
SEARCH_BROADCAST_CLIENT_RECV_PORT = 35323 
SEARCH_BROADCAST_SERVER_RECV_PORT = 35322 
SEARCH_SERVER_POINT_PORT = 35369 

SEARCH_MULITI_IP = "239.0.0.2" 


@dataclass 
class SearchDeviceInfo: 
ip: str 
model: str 
mac: str 
firmware_version: str 
chipid: str 
active_status: bool 


class SearchClient(object): 

def __init__(self, callback: Callable[[list[SearchDeviceInfo]], None]): 
self._callback = callback 
self._lock = threading.Lock() 
self._event = threading.Event() 
self._socket = None 
self._run = False 

config_cfg = config.get("config") 
self._search_ips = config_cfg.get("searchIps", []) 
self._search_port = config_cfg.get("searchPort", 80) 
self._ignore_ip = config_cfg.get("ignoreIp", []) 

if len(self._search_ips): 
self._search = self._ping_search 
else: 
self._search = self._aiotap_search 

def _open_socket(self, host_ip): 
try: 
# 创建UDP socket 
self._socket = socket.socket(socket.AF_INET, socket.SOCK_DGRAM, 
socket.IPPROTO_UDP) 
# 允许端口复用 
self._socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1) 
# 绑定监听多播数据包的端口 
self._socket.bind((host_ip, SEARCH_CLIENT_RECV_PORT)) 
# 声明该socket为多播类型 
self._socket.setsockopt(socket.IPPROTO_IP, socket.IP_MULTICAST_TTL, 
255) 
# 加入多播组，组地址由第三个参数制定 
# socket.inet_aton  ip转为二进制 
# socket.INADDR_ANY 所有地址 
mreq = struct.pack("=4sl", socket.inet_aton(SEARCH_MULITI_IP), 
socket.INADDR_ANY) 

self._socket.setsockopt(socket.IPPROTO_IP, 
socket.IP_ADD_MEMBERSHIP, mreq) 
self._socket.settimeout(1) 
# self._socket.setblocking(False) 
except Exception as e: 
logger.error(f"open socket fail! {e}") 
if self._socket: 
self._socket.close() 
self._socket = None 
return False 
return True 

def _close_socket(self): 
try: 
mreq = struct.pack("=4sl", socket.inet_aton(SEARCH_MULITI_IP), 
socket.INADDR_ANY) 
self._socket.setsockopt(socket.IPPROTO_IP, 
socket.IP_DROP_MEMBERSHIP, mreq) 
self._socket.close() 
except Exception as e: 
logger.error(f"close socket fail! {e}") 
finally: 
self._socket = None 

def _ping_search(self) -> list[SearchDeviceInfo]: 
with ThreadPoolExecutor(max_workers=len(self._search_ips)) as executor: 
results = executor.map( 
lambda ip: ping_ip_port(ip, self._search_port), 
self._search_ips) 

device_list: list[SearchDeviceInfo] = [] 
for i, result in enumerate(results): 
if result: 
device_list.append( 
SearchDeviceInfo(self._search_ips[i], "", "", "", "", 
False)) 

device_list = list( 
filter(lambda dev: dev.ip not in self._ignore_ip, device_list)) 

time.sleep(2) 
return device_list 

def _aiotap_search(self) -> list[SearchDeviceInfo]: 
magic = 0x7857B189 
crc = 0 
cmd = 1 
error_code = 0 
data_len = 0 
reserved = 0 

mreq = struct.pack("=IIIIHH", magic, crc, cmd, error_code, data_len, 
reserved) 
crc = binascii.crc32(mreq) 

mreq = struct.pack("!IIIIHH", magic, crc, cmd, error_code, data_len, 
reserved) 

try: 
self._socket.sendto(mreq, 
(SEARCH_MULITI_IP, SEARCH_SERVER_RECV_PORT)) 
except Exception as e: 
logger.error(f"send fail! {e}") 
self._socket.close() 
self._socket = None 
return [] 

start_time = time.time() 
device_list: list[SearchDeviceInfo] = [] 
while True: 
curr_time = time.time() 

if curr_time - start_time > 2: 
break 

try: 
data, address = self._socket.recvfrom(4096) 
magic, crc, cmd, error_code, data_len, reserved = struct.unpack( 
'!IIIIHH', data[0:20]) 
if data_len == 0: 
continue 

end = 20 + data_len 
if data[-1] == 0: 
end -= 1 

info = json.loads(data[20:end].decode()) 

if self._device_type == 'all' or self._device_type == info[ 
'type']: 

chipid = "" 
cpu_id = info.get('cpu_id', '') 
flash_id = info.get('flash_id', '') 
chipid = '' 
if len(cpu_id) > 0: 
chipid = cpu_id 
elif len(flash_id) > 0: 
chipid = flash_id 

device_info = SearchDeviceInfo(info["ip"], info["model"], 
info["mac"], 
info["firmware_version"],]
要求把提示词部分写到项目中文件名为 prompt.md 所有页面设计现代化  一定要美观，所有文案都是中文，表单提交需要验证，且提交要有提示，不允许使用原生的 alert confirm 都要用ui 设计，，需求做完写下一下readme 文档 ,最后做写 一个 自测文档说明（简单文字说明即可 不要md格式，每个要求 30-50字左右） 主要写 这几项： 自测情况 - 硬性门槛说明 自测情况 - 交付完整性说明 自测情况 - 工程与架构质量说明 自测情况 - 工程细节与专业度说明，自测情况 - Prompt 需求理解与适配度说明，自测情况 - 美观度说明，最后帮我依照 checklist.md 文件要求测试
