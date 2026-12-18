@echo off
start "HireFlow Backend (8000)" cmd /k "cd /d D:\PYThonHIREFLOW\backend && .venv\Scripts\uvicorn.exe app.main:app --reload"
start "HireFlow Frontend (3000)" cmd /k "cd /d D:\PYThonHIREFLOW\open-resume && npm run dev"