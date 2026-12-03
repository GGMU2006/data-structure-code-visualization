@echo off
cd /d "%~dp0"
node scripts\test-preview.mjs
if not "%errorlevel%"=="0" pause
