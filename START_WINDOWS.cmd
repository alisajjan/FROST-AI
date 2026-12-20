@echo off
setlocal
cd /d "%~dp0"
set PYTHONUTF8=1
if exist ".venv\Scripts\python.exe" (
 set "FROSTPY=.venv\Scripts\python.exe"
) else (
 set "FROSTPY=python"
)
echo Open http://127.0.0.1:8000 in Chrome. To stop the app, press Ctrl+C in this window.
"%FROSTPY%" src\app.py
pause
