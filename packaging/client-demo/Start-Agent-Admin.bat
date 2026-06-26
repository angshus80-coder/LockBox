@echo off
setlocal
cd /d "%~dp0agent"
echo LockBox Agent will request Administrator permission.
echo Approve the Windows UAC prompt so USB and website blocking can work.
powershell.exe -ExecutionPolicy Bypass -File "%~dp0agent\run-agent-admin.ps1"
endlocal

