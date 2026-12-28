@echo off
setlocal
title Small Town Defense 2030
cd /d "%~dp0" || exit /b 1
if not exist "Small-Town-Defense-2030.html" (
    echo Extract the whole game folder before running Play-2030.cmd.
    pause
    exit /b 1
)
set "NODE=node.exe"
if exist "%ProgramFiles%\nodejs\node.exe" set "NODE=%ProgramFiles%\nodejs\node.exe"
"%NODE%" -e "process.exit(Number(process.versions.node.split('.')[0]) >= 24 ? 0 : 1)" >nul 2>&1
if errorlevel 1 (
    echo This launcher needs Node.js 24 or newer.
    echo You can also open Small-Town-Defense-2030.html in Edge or Chrome.
    pause
    exit /b 1
)
if /i "%~1"=="--check" (
    "%NODE%" --disable-warning=ExperimentalWarning server.mjs --check-launch
    if errorlevel 1 exit /b 1
    exit /b 0
)
echo Starting Small Town Defense 2030...
"%NODE%" --disable-warning=ExperimentalWarning server.mjs --play
if errorlevel 1 (
    echo The game could not start. See the message above.
    pause
    exit /b 1
)
