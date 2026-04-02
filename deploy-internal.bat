@echo off
cd /d "%~dp0"

echo ========================================
echo   Project Flow Manager - Deploy
echo ========================================
echo.

echo Setting up environment...
set TEMP=%CD%\temp
set TMP=%CD%\temp
if not exist "%TEMP%" mkdir "%TEMP%"
set NODE_OPTIONS=--max-old-space-size=4096

echo.
echo Step 0: Checking required files...
if not exist "prisma\schema.prisma" (
    echo [ERROR] prisma\schema.prisma not found!
    echo Please ensure you downloaded the complete project package.
    echo.
    echo Current directory: %CD%
    echo.
    dir /b prisma
    echo.
    pause
    exit /b 1
)
echo [OK] prisma\schema.prisma found

if not exist ".env" (
    if exist ".env.example" (
        echo [INFO] Creating .env file from .env.example...
        copy ".env.example" ".env" >nul
        echo [OK] .env file created
    ) else (
        echo [WARNING] .env.example not found, creating .env manually...
        echo DATABASE_URL="file:./db/custom.db" > .env
        echo NODE_ENV=production >> .env
        echo PORT=3000 >> .env
        echo [OK] .env file created
    )
) else (
    echo [OK] .env file exists
)
echo.

echo Step 1: Installing dependencies...
if not exist "node_modules\" (
    echo [INFO] Dependencies not found, installing...
    echo This may take several minutes...
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Dependency installation failed!
        pause
        exit /b 1
    )
    echo [SUCCESS] Dependencies installed
) else (
    echo [INFO] Dependencies already installed
    echo Skipping npm install
)
echo.

echo Step 2: Generating Prisma Client...
echo [INFO] Running: npm run db:generate
call npm run db:generate
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Prisma Client generation failed!
    echo.
    echo Please check:
    echo 1. prisma\schema.prisma file exists
    echo 2. .env file exists with DATABASE_URL
    echo.
    pause
    exit /b 1
)
echo [SUCCESS] Prisma Client generated
echo.

echo Step 3: Initializing database...
echo [INFO] Running: npm run db:push
call npm run db:push
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Database initialization failed!
    pause
    exit /b 1
)
echo [SUCCESS] Database initialized
echo.

echo Step 4: Initializing admin account...
echo [INFO] Running: npm run init:admin
call npm run init:admin
echo [INFO] Admin initialization completed
echo.

echo Step 5: Building project (this will take several minutes)...
echo Please wait...
call npm run build
if not exist ".next\standalone\server.js" (
    echo [ERROR] Build failed - server.js not found
    pause
    exit /b 1
)
echo [SUCCESS] Build completed
echo.

echo Step 6: Starting application...
echo.
echo Starting Project Flow Manager...
echo ========================================
pm2 start ecosystem.config.js
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Application startup failed!
    echo Please check logs: pm2 logs project-flow-manager
    pause
    exit /b 1
)
echo.

echo ========================================
echo   Deployment Complete!
echo ========================================
echo.
echo Application URL: http://localhost:3000
echo Username: admin
echo Password: admin123
echo.
echo Checking status...
pm2 status
echo.
echo ========================================
echo Application is running!
echo ========================================
echo.
echo Useful commands:
echo   pm2 status       - Check application status
echo   pm2 logs         - View application logs
echo   pm2 restart      - Restart the application
echo   pm2 stop         - Stop the application
echo.
