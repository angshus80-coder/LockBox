@echo off
setlocal
cd /d "%~dp0"

set "NODE_EXE=%~dp0runtime\nodejs\node.exe"
if not exist "%NODE_EXE%" set "NODE_EXE=C:\Program Files\nodejs\node.exe"
if not exist "%NODE_EXE%" (
  echo Node.js runtime was not found.
  echo Please ask the LockBox provider for a complete demo package.
  pause
  exit /b 1
)

if not exist "server\.env" copy "server\.env.example" "server\.env" >nul

echo Preparing LockBox local database...
"%NODE_EXE%" "server\src\db.js" migrate
"%NODE_EXE%" "server\src\seed.js"

echo Starting LockBox API server...
start "LockBox API Server" /min "%NODE_EXE%" "%~dp0server\src\app.js"

timeout /t 3 /nobreak >nul

echo Opening LockBox Admin...
set "ELECTRON_EXE=%~dp0admin-app\node_modules\electron\dist\electron.exe"
if not exist "%ELECTRON_EXE%" (
  echo Electron runtime was not found.
  echo Please ask the LockBox provider for a complete demo package.
  pause
  exit /b 1
)

start "LockBox Admin" "%ELECTRON_EXE%" "%~dp0admin-app"
endlocal

