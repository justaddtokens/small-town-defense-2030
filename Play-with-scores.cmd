@echo off
cd /d "%~dp0"
set "HOST=127.0.0.1"
set "PORT=2030"
echo Open http://127.0.0.1:2030 in your browser when the server is ready.
node server.mjs
pause
