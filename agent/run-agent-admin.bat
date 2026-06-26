@echo off
setlocal
cd /d "%~dp0"
echo LockBox Agent will request Administrator permission.
echo Approve the Windows UAC prompt to allow USB and website-blocking controls.
powershell.exe -ExecutionPolicy Bypass -File "%~dp0run-agent-admin.ps1"
endlocal
