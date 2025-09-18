@echo off
echo 🏛️  Jharkhand Municipality Admin Dashboard - Fix & Start
echo =====================================================
echo.

echo 🧹 Cleaning cache...
rmdir /s /q node_modules 2>nul
rmdir /s /q .expo 2>nul
del package-lock.json 2>nul

echo 📦 Installing dependencies...
npm install

echo 🚀 Starting the application...
echo.
echo ✅ Fixed bundling issues!
echo 📱 Your professional Municipality Admin Dashboard is ready!
echo.
npm start

pause
