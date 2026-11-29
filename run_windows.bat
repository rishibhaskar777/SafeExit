@echo off
cd /d "%~dp0"
python safeexit.py
if errorlevel 1 py safeexit.py
if errorlevel 1 (echo. & echo Python 3 is needed: https://www.python.org/downloads/ & pause)
