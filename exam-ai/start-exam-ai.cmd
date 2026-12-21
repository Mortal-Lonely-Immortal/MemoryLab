@echo off
setlocal
rem MemoryLab AI quiz service (exam-ai, http://127.0.0.1:18083)
cd /d "%~dp0"
if exist "%~dp0ExamAI.exe" (
  start "" "%~dp0ExamAI.exe"
  exit /b 0
)
where pythonw >nul 2>nul
if not errorlevel 1 (
  start "" pythonw "%~dp0server.py"
  exit /b 0
)
echo ExamAI.exe not found. Start MemoryLab via MemoryLabNext10.exe.
exit /b 1
