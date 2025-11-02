@echo off
echo ═══════════════════════════════════════════════════
echo    Drone Telemetry System - Starting...
echo ═══════════════════════════════════════════════════
echo.

REM Check if node_modules exist, if not run npm install
if not exist "server\node_modules" (
    echo Installing server dependencies...
    cd server
    call npm install
    cd ..
    echo.
)

if not exist "client\node_modules" (
    echo Installing client dependencies...
    cd client
    call npm install
    cd ..
    echo.
)

echo Starting server and client...
echo.
echo Server will run on: http://localhost:8080
echo Client will run on: http://localhost:5173
echo.
echo Press Ctrl+C to stop both services
echo ═══════════════════════════════════════════════════
echo.

REM Start both in parallel
start "Drone Telemetry Server" cmd /k "cd server && npm start"
timeout /t 3 /nobreak >nul
start "Drone Dashboard Client" cmd /k "cd client && npm run dev"

echo.
echo Both services starting in separate windows...
echo Close this window or press any key to exit launcher.
pause >nul
