@echo off
echo 🏛️  Starting Jharkhand Municipality Backend Server
echo ===============================================
echo.

cd backend

echo 📦 Installing backend dependencies...
npm install

echo 🚀 Starting backend server...
echo.
echo ✅ Backend will be available at: http://localhost:5000
echo 📊 Health check: http://localhost:5000/api/health
echo.

npm start
