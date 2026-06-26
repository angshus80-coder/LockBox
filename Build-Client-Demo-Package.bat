@echo off
setlocal
cd /d "%~dp0"
powershell.exe -ExecutionPolicy Bypass -File "%~dp0packaging\client-demo\Build-Client-Demo-Package.ps1"
endlocal
