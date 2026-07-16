# Kill existing processes on the dev ports
Get-NetTCPConnection -LocalPort 3000,5173 -ErrorAction SilentlyContinue |
    Select-Object -ExpandProperty OwningProcess -Unique |
    Stop-Process -Force

# Give Windows a moment to release the ports
Start-Sleep -Seconds 1

# Start backend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\backend'; npm run dev"

# Start frontend
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\frontend'; npm run dev"