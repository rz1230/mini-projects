#!/bin/bash
echo "==================================="
echo "  AI Chat 本地服务器"
echo "==================================="
echo ""
echo "正在启动服务器..."
echo ""

# 获取脚本所在目录
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

# 检查 Python 版本并启动服务器
if command -v python3 &> /dev/null; then
    echo "服务器地址: http://localhost:8080"
    echo ""
    echo "请在浏览器中打开上面的地址"
    echo "按 Ctrl+C 停止服务器"
    echo ""
    python3 -m http.server 8080
elif command -v python &> /dev/null; then
    echo "服务器地址: http://localhost:8080"
    echo ""
    echo "请在浏览器中打开上面的地址"
    echo "按 Ctrl+C 停止服务器"
    echo ""
    python -m SimpleHTTPServer 8080
else
    echo "错误: 未找到 Python，请安装 Python 后重试"
    exit 1
fi
