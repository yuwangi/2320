#!/usr/bin/env bash
set -e

COMMAND=$1

if [ "$COMMAND" = "electron" ]; then
    echo "🚀 启动 Electron 桌面版..."
    echo "正在后台启动服务端容器 (API)..."
    docker compose up -d backend
    
    echo "正在构建前端资源..."
    cd frontend
    npm install --legacy-peer-deps
    npm run build
    
    echo "正在启动 Electron 客户端..."
    cd ../electron
    npm install
    npm start
else
    echo "🧹 停掉旧容器并重启 Web 版..."
    docker compose down -v
    docker compose up --build -d
    echo "✨ Web 版已启动。支持访问 http://localhost:3207"
    echo "💡 提示: 若需体验 Electron 桌面版，请执行 'sh run.sh electron'"
fi
