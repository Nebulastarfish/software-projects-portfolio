@echo off
title Offline AI ^& Phone Controller
echo ===================================================
echo   Starting Offline AI System ^& Phone Controller
echo ===================================================

cd /d "%~dp0"

if not exist node_modules (
    echo [INFO] Installing dependencies for the first time...
    call npm install
)

echo [INFO] Starting the local server...
start /B npm run dev > server_logs.txt 2>&1

echo [INFO] Waiting for the server to initialize (5 seconds)...
timeout /t 5 /nobreak > nul

echo [INFO] Launching the App interface...
:: Try to launch as a standalone Edge app, fallback to default browser
start msedge --app=http://localhost:3000 || start http://localhost:3000

echo.
echo [SUCCESS] The application is running!
echo Keep this window open. Closing this window will stop the server.
echo Press any key to stop the server and exit...
pause > nul

:: When user presses a key, kill the node processes started by npm
echo [INFO] Stopping server...
taskkill /F /IM node.exe > nul 2>&1
exit
