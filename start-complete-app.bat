@echo off
echo 🏛️  Jharkhand Municipality Admin Dashboard - Complete Startup
echo ===========================================================
echo.

echo 📦 Installing frontend dependencies...
npm install

echo 📦 Installing backend dependencies...
cd backend
npm install
cd ..

echo 🖥️  Starting Backend Server...
start "Jharkhand Municipality Backend" cmd /k "cd backend && echo Backend Server Starting... && npm start"

echo ⏳ Waiting for backend to initialize...
timeout /t 5 /nobreak > nul

echo 📱 Starting Frontend App...
echo.
echo ✅ Complete system starting!
echo 🌐 Backend: http://localhost:5000
echo 📱 Frontend: Will open automatically
echo.
echo 👥 Test Login:
echo    Email: admin@ranchi.gov.in
echo    Password: admin123
echo    Role: Municipality Admin
echo.

npm start
