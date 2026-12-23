@echo off
title PanelShop OS - Celestial Group LLC (Port 8090)
echo Starting Celestial Group LLC — PanelShop OS...
echo.
start "" "http://localhost:8090/"
node "%~dp0server.js"
pause
