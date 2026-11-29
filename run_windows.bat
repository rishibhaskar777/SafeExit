@echo off
cd /d "%~dp0"
title SafeExit

python --version >nul 2>nul
if not errorlevel 1 (
  python safeexit.py
  goto end
)
py -3 --version >nul 2>nul
if not errorlevel 1 (
  py -3 safeexit.py
  goto end
)
echo.
echo Python 3.9 or newer is needed: https://www.python.org/downloads/
echo (During setup, tick "Add python.exe to PATH".)

:end
echo.
pause
