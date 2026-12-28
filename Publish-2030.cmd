@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title Publish Small Town Defense 2030
node tools\publish.mjs
set "result=%ERRORLEVEL%"
echo.
pause
exit /b %result%
