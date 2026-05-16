from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional
from discovery_service import discovery_service, SearchDeviceInfo
from loguru import logger
import uvicorn
import os

app = FastAPI(title="Device Discovery API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ManualDevice(BaseModel):
    ip: str = Field(..., pattern=r"^(\d{1,3}\.){3}\d{1,3}$")
    model: str

@app.get("/api/devices")
async def get_devices():
    return discovery_service.get_devices()

@app.post("/api/scan")
async def scan_devices():
    try:
        devices = discovery_service.scan()
        return {"success": True, "count": len(devices), "devices": devices}
    except Exception as e:
        logger.error(f"Scan error: {e}")
        raise HTTPException(status_code=500, detail="扫描失败")

@app.delete("/api/devices/{mac}")
async def delete_device(mac: str):
    if discovery_service.remove_device(mac):
        return {"success": True, "message": "设备已移除"}
    raise HTTPException(status_code=404, detail="设备未找到")

@app.post("/api/devices/manual")
async def add_manual(device: ManualDevice):
    try:
        new_device = discovery_service.add_manual_device(device.ip, device.model)
        return {"success": True, "device": new_device}
    except Exception as e:
        logger.error(f"Manual add error: {e}")
        raise HTTPException(status_code=500, detail="添加失败")

@app.get("/health")
async def health():
    return {"status": "ok"}

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8207))
    uvicorn.run(app, host="0.0.0.0", port=port)
