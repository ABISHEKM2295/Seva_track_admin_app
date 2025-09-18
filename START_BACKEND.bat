@echo off
echo 🏛️ Government of Jharkhand - Municipal Services Backend
echo ========================================================
echo.
echo Starting MongoDB Atlas Backend Server...
echo.

cd backend
echo Installing dependencies...
call npm install

echo.
echo Starting backend server...
call npm start

pause
