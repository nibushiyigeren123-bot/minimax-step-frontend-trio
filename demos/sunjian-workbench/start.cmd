@echo off
setlocal
cd /d "%~dp0"
echo Open http://127.0.0.1:8848/ in your browser.
echo Close this window or press Ctrl+C to stop this instance.
python -B -u server.py
if errorlevel 1 pause
