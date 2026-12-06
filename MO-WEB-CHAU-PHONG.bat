@echo off
title CHAU PHONG TECH - LOCAL SERVER
cd /d "%~dp0"
echo Dang khoi dong Website Chau Phong Tech tai http://localhost:4173 ...
start "" "http://localhost:4173"
npx --yes serve . -l 4173
pause
