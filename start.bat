@echo off
setlocal
chcp 65001 >nul 2>nul
cd /d "%~dp0"
title Maoliang Cat Community

echo ==========================================
echo   Maoliang Cat Community - One-click Start
echo ==========================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js not found. Please install Node.js 22+ first.
    echo         https://nodejs.org/
    pause
    exit /b 1
)

if not exist node_modules (
    echo [1/2] Installing dependencies...
    call npm install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

if "%DATABASE_URL%"=="" (
    echo [WARN] DATABASE_URL is not set.
    echo        The app needs a PostgreSQL database. Set DATABASE_URL in .env,
    echo        or run it via Render where DATABASE_URL is injected automatically.
    echo.
)

echo [2/2] Starting server...
echo.
echo   First run? Seed demo data with:  set DATABASE_URL=... ^&^& npm run seed
echo   Press Ctrl+C to stop.
echo.
call npm start
pause
