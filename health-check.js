#!/usr/bin/env node

/**
 * Jharkhand Municipality Admin Dashboard - Health Check & Error Resolution
 * This script diagnoses and fixes common issues
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

console.log('🏛️  Jharkhand Municipality Admin Dashboard - Health Check');
console.log('========================================================');

// Health check functions
function checkNodeVersion() {
  console.log('🔍 Checking Node.js version...');
  const version = process.version;
  console.log(`📦 Node.js version: ${version}`);
  
  if (parseInt(version.slice(1)) < 18) {
    console.log('⚠️  Warning: Node.js 18+ recommended for best compatibility');
  } else {
    console.log('✅ Node.js version is compatible');
  }
}

function checkRequiredFiles() {
  console.log('\n🔍 Checking required files...');
  
  const requiredFiles = [
    'package.json',
    'app.json',
    'src/services/api.ts',
    'src/contexts/UserContext.tsx',
    'src/components/GradientBackground.tsx',
    'backend/server.js',
    'backend/package.json'
  ];
  
  let allFilesPresent = true;
  
  for (const file of requiredFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}`);
    } else {
      console.log(`❌ Missing: ${file}`);
      allFilesPresent = false;
    }
  }
  
  return allFilesPresent;
}

function checkDependencies() {
  console.log('\n🔍 Checking dependencies...');
  
  try {
    // Check if node_modules exists
    if (!fs.existsSync('node_modules')) {
      console.log('📦 Installing frontend dependencies...');
      execSync('npm install', { stdio: 'inherit' });
    } else {
      console.log('✅ Frontend dependencies installed');
    }
    
    // Check backend dependencies
    if (!fs.existsSync('backend/node_modules')) {
      console.log('📦 Installing backend dependencies...');
      execSync('npm install', { cwd: 'backend', stdio: 'inherit' });
    } else {
      console.log('✅ Backend dependencies installed');
    }
    
    return true;
  } catch (error) {
    console.log('❌ Error installing dependencies:', error.message);
    return false;
  }
}

function fixCommonIssues() {
  console.log('\n🔧 Fixing common issues...');
  
  // Fix TypeScript declaration issue
  const typesDir = 'types';
  if (!fs.existsSync(typesDir)) {
    fs.mkdirSync(typesDir, { recursive: true });
  }
  
  const typeDeclaration = `declare module 'react-native-vector-icons/Feather' {
  import { Component } from 'react';
  import { TextProps } from 'react-native';

  interface IconProps extends TextProps {
    name: string;
    size?: number;
    color?: string;
  }

  export default class Icon extends Component<IconProps> {}
}`;
  
  fs.writeFileSync('types/react-native-vector-icons.d.ts', typeDeclaration);
  console.log('✅ Fixed TypeScript declarations');
  
  // Create tsconfig.json if missing
  if (!fs.existsSync('tsconfig.json')) {
    const tsConfig = {
      "extends": "expo/tsconfig.base",
      "compilerOptions": {
        "strict": true,
        "typeRoots": ["./types", "./node_modules/@types"]
      },
      "include": ["**/*.ts", "**/*.tsx", "./types/**/*"]
    };
    
    fs.writeFileSync('tsconfig.json', JSON.stringify(tsConfig, null, 2));
    console.log('✅ Created tsconfig.json');
  }
  
  // Create .env file for backend if missing
  const backendEnv = `NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb+srv://abishek:abishek123@cluster0.cdzk37l.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0
JWT_SECRET=jharkhand-municipality-secret-key-2024`;
  
  if (!fs.existsSync('backend/.env')) {
    fs.writeFileSync('backend/.env', backendEnv);
    console.log('✅ Created backend .env file');
  }
}

function generateStartupScript() {
  console.log('\n📝 Generating startup scripts...');
  
  // Windows batch file
  const windowsScript = `@echo off
echo Starting Jharkhand Municipality Admin Dashboard...
echo.
echo Starting Backend Server...
start "Backend Server" cmd /k "cd backend && npm start"
timeout /t 3 /nobreak > nul
echo.
echo Starting Frontend App...
npm start
`;
  
  fs.writeFileSync('start-app.bat', windowsScript);
  
  // Cross-platform Node.js script
  const nodeScript = `#!/usr/bin/env node
const { spawn } = require('child_process');
const path = require('path');

console.log('🏛️  Starting Jharkhand Municipality Admin Dashboard...');
console.log('');

// Start backend
console.log('🖥️  Starting Backend Server...');
const backend = spawn('npm', ['start'], {
  cwd: path.join(__dirname, 'backend'),
  stdio: 'inherit',
  shell: true
});

// Wait a moment then start frontend
setTimeout(() => {
  console.log('📱 Starting Frontend App...');
  const frontend = spawn('npm', ['start'], {
    stdio: 'inherit',
    shell: true
  });
  
  frontend.on('close', (code) => {
    console.log('Frontend closed with code', code);
    backend.kill();
  });
}, 3000);

backend.on('close', (code) => {
  console.log('Backend closed with code', code);
});
`;
  
  fs.writeFileSync('start-app.js', nodeScript);
  console.log('✅ Created startup scripts');
}

function displayInstructions() {
  console.log('\n🚀 READY TO START!');
  console.log('==================');
  console.log('');
  console.log('📱 To start the complete application:');
  console.log('   Option 1: node start-app.js');
  console.log('   Option 2 (Windows): start-app.bat');
  console.log('');
  console.log('🔧 Manual startup:');
  console.log('   1. Backend:  cd backend && npm start');
  console.log('   2. Frontend: npm start');
  console.log('');
  console.log('🌐 URLs:');
  console.log('   Backend API: http://localhost:5000');
  console.log('   Frontend: Will open automatically');
  console.log('');
  console.log('👥 Test Login:');
  console.log('   Email: admin@ranchi.gov.in');
  console.log('   Password: admin123');
  console.log('   Role: Municipality Admin');
  console.log('');
  console.log('🎯 Features Available:');
  console.log('   ✅ Multi-role authentication');
  console.log('   ✅ Issue management with real-time updates');
  console.log('   ✅ Professional UI with Indian patriotic theme');
  console.log('   ✅ Department and field worker management');
  console.log('   ✅ Analytics dashboard with charts');
  console.log('   ✅ Image upload functionality');
  console.log('   ✅ Pull-to-refresh and offline support');
  console.log('');
  console.log('🏛️  Built for the people of Jharkhand!');
}

// Main health check function
function runHealthCheck() {
  try {
    checkNodeVersion();
    
    const filesOk = checkRequiredFiles();
    if (!filesOk) {
      console.log('\n❌ Some required files are missing. Please ensure all files are present.');
      return;
    }
    
    const depsOk = checkDependencies();
    if (!depsOk) {
      console.log('\n❌ Failed to install dependencies. Please check your internet connection.');
      return;
    }
    
    fixCommonIssues();
    generateStartupScript();
    
    console.log('\n✅ HEALTH CHECK PASSED!');
    console.log('All systems are ready to go!');
    
    displayInstructions();
    
  } catch (error) {
    console.error('\n❌ Health check failed:', error.message);
    console.log('\n🔧 Try running: npm install && cd backend && npm install');
  }
}

// Run the health check
runHealthCheck();
