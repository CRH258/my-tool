#!/bin/zsh
cd "$(dirname "$0")"
PORT=8765
echo "正在啟動直式路線圖生成器本地伺服器：http://localhost:$PORT"
(sleep 1 && open "http://localhost:$PORT/index.html") &
python3 -m http.server $PORT
