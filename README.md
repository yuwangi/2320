# 设备发现工具 (Device Discovery Tool)

这是一个基于 Electron 和 Docker 实现的现代化设备发现工具。支持 UDP 多播自动搜索设备，并提供美观的 Web 控制面板。

## 🛠 技术栈

- **Frontend**: React + Tailwind CSS + Framer Motion
- **Backend**: Python (FastAPI + UDP discovery)
- **Desktop**: Electron
- **Containerization**: Docker & Docker Compose

## 🚀 启动指南 (How to Run)

### 1. Web 预览版 (推荐)
确保 Docker Desktop 已启动，然后在根目录执行：
```bash
docker compose up --build
```

### 2. Electron 桌面版 (一键启动)
我们在 `run.sh` 中增加了一键构建和启动功能，执行以下命令即可：
```bash
sh run.sh electron
```
该命令会自动在后台启动 Docker API 服务，构建最新前端包，并直接带起 Electron 原生桌面窗口。

### 3. Electron 桌面版 (手动分步启动)
如果您不想使用一键脚本，或者需要在开发过程中单独调试，您可以手动执行以下步骤：

1. **后台启动服务端 API (Docker)**:
   ```bash
   docker compose up -d backend
   ```
2. **构建前端静态资源**:
   ```bash
   cd frontend
   npm install --legacy-peer-deps
   npm run build
   cd ..
   ```
3. **启动 Electron 桌面端**:
   ```bash
   cd electron
   npm install
   npm start
   ```

## 🔗 服务地址 (Services)

- **Frontend (Web)**: [http://localhost:3207](http://localhost:3207)
- **Backend API**: [http://localhost:8207](http://localhost:8207)

## 🧪 功能验证 (Verification)

1. **自动扫描**：点击页面顶部的“开始扫描”按钮，后端将发送 UDP 多播包并监听响应。
2. **手动添加**：在左侧表单输入 IP（如 `192.168.1.1`）和型号，点击添加，验证 Zod 表单校验。
3. **设备管理**：列表展示发现的设备，点击“删除”图标将弹出自定义 UI 确认框。
4. **测试局域网自动发现功能 (Mock 模拟)**：
   由于 Mac Docker 的网络隔离，容器 UDP 组播无法到达物理局域网。为了方便您验证，我内置了一个 `mock_device.py` 脚本：
   - 保持项目启动，打开一个**新终端**运行：
     ```bash
     docker exec -it 2320-backend-1 python /app/mock_device.py
     ```
   - 回到前端页面点击“**开始扫描**”，即可秒级发现 "Mock 智能网关 V1" 虚拟设备。

