@echo off
title FraudLens GraphRAG (Close this window to stop server)
cd /d "%~dp0"
echo Starting FraudLens GraphRAG dashboard...
python -m src.web_app --open
if errorlevel 1 (
    echo.
    echo Failed to start. Make sure Python 3.10+ is installed and on PATH.
    pause
)
