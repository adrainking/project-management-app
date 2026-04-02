@echo off
cd /d "%~dp0"

echo ========================================
echo   Starting Project Flow Manager
echo ========================================
echo.

echo Starting application...
pm2 start ecosystem.config.js

echo.
echo ========================================
echo   Application Started
echo ========================================
echo.
echo URL: http://localhost:3000
echo Username: admin
echo Password: admin123
echo.
echo Checking status...
pm2 status
echo.
echo ========================================
echo Application is running!
echo ========================================
