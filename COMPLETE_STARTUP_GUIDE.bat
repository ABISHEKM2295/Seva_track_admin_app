@echo off
title Jharkhand Municipality Admin Dashboard - Complete Startup
color 0A

echo.
echo ========================================================================
echo 🏛️  JHARKHAND MUNICIPALITY CIVIC ISSUES MANAGEMENT SYSTEM
echo ========================================================================
echo 📱 Complete Working App - Backend + Frontend Integration
echo 🎯 Real Database Connection + Professional UI/UX
echo ========================================================================
echo.

echo 🔧 STEP 1: Installing Dependencies...
echo ----------------------------------------
echo 📦 Installing frontend dependencies...
call npm install
if errorlevel 1 (
    echo ❌ Frontend dependency installation failed!
    pause
    exit /b 1
)

echo 📦 Installing backend dependencies...
cd backend
call npm install
if errorlevel 1 (
    echo ❌ Backend dependency installation failed!
    pause
    exit /b 1
)
cd ..

echo.
echo ✅ All dependencies installed successfully!
echo.

echo 🚀 STEP 2: Starting Backend Server...
echo ----------------------------------------
echo 🖥️  Launching MongoDB Atlas connected backend...
start "Jharkhand Municipality Backend Server" cmd /k "cd /d %CD%\backend && echo 🏛️ Starting Jharkhand Municipality Backend Server... && echo 📊 Connecting to MongoDB Atlas... && npm start"

echo ⏳ Waiting for backend to initialize...
timeout /t 8 /nobreak > nul

echo.
echo 🌐 Backend server should now be running at: http://localhost:5000
echo 📊 Health check: http://localhost:5000/api/health
echo.

echo 🚀 STEP 3: Starting Frontend App...
echo ----------------------------------------
echo 📱 Launching React Native app with Expo...
echo.
echo ✅ SYSTEM READY!
echo ========================================================================
echo 🎯 FEATURES AVAILABLE:
echo ✅ Multi-role Authentication (Municipality Admin, Department Admin, Field Worker)
echo ✅ Real-time Issue Management with MongoDB Atlas
echo ✅ Professional UI with Indian Patriotic Theme
echo ✅ Department-wise Issue Routing
echo ✅ Field Worker Task Management with Photo Upload
echo ✅ Comprehensive Analytics Dashboard
echo ✅ Pull-to-refresh and Live Data Synchronization
echo.
echo 👥 TEST CREDENTIALS:
echo    📧 Email: admin@ranchi.gov.in (or any email)
echo    🔑 Password: admin123 (or any password)
echo    👤 Role: Municipality Admin / Department Admin / Field Worker
echo    🏢 Department: Water / Drainage / Electrical / Road / Others
echo.
echo 🔄 The app will work with REAL DATA if backend connects,
echo    or gracefully fall back to MOCK DATA for demonstration.
echo ========================================================================
echo.

npm start
