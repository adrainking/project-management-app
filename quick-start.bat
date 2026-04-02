@echo off
cd /d "%~dp0"
pm2 start ecosystem.config.js
echo.
echo Application started! Check status: pm2 status
echo.
pause
