@echo off
chcp 65001 >nul
echo ========================================
echo   项目流程进度管理工具
echo ========================================
echo.
echo 正在启动应用...
echo.

set NODE_ENV=production

REM 检查是否已构建
if not exist ".next\standalone\server.js" (
    echo [错误] 未找到构建文件！
    echo 请先运行: npm run build
    echo.
    pause
    exit /b 1
)

REM 启动应用
node .next\standalone\server.js

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [错误] 应用启动失败！
    pause
)
