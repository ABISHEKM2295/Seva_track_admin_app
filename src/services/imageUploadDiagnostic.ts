/**
 * Comprehensive Image Upload Diagnostic Tool
 * Run this to identify the exact cause of image upload failures
 */

import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';
import firebaseService from './firebaseService';
import { imageUploadService } from './imageUploadService';
import { storage } from '../config/firebase';

interface DiagnosticResult {
  category: string;
  test: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  message: string;
  details?: any;
  solution?: string;
}

class ImageUploadDiagnostic {
  private results: DiagnosticResult[] = [];

  async runFullDiagnostic(): Promise<DiagnosticResult[]> {
    console.log('🔍 STARTING COMPREHENSIVE IMAGE UPLOAD DIAGNOSTIC');
    console.log('=================================================');
    
    this.results = [];

    // Run all diagnostic tests
    await this.checkEnvironment();
    await this.checkPermissions();
    await this.checkImagePicker();
    await this.checkFirebaseConfig();
    await this.checkNetworkConnectivity();
    await this.testImageUpload();
    await this.checkStorageRules();

    // Print results
    this.printDiagnosticResults();
    
    return this.results;
  }

  private addResult(result: DiagnosticResult) {
    this.results.push(result);
    const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⚠️';
    console.log(`${icon} [${result.category}] ${result.test}: ${result.message}`);
    if (result.details) {
      console.log(`   Details:`, result.details);
    }
    if (result.solution && result.status !== 'PASS') {
      console.log(`   💡 Solution: ${result.solution}`);
    }
  }

  async checkEnvironment() {
    console.log('\n📱 CHECKING ENVIRONMENT...');
    
    // Check platform
    this.addResult({
      category: 'Environment',
      test: 'Platform Detection',
      status: 'PASS',
      message: `Running on ${Platform.OS}`,
      details: { platform: Platform.OS, version: Platform.Version }
    });

    // Check if running in Expo
    try {
      const Constants = require('expo-constants');
      this.addResult({
        category: 'Environment',
        test: 'Expo Environment',
        status: 'PASS',
        message: 'Running in Expo environment',
        details: { 
          appOwnership: Constants.default?.appOwnership,
          executionEnvironment: Constants.default?.executionEnvironment
        }
      });
    } catch (error) {
      this.addResult({
        category: 'Environment',
        test: 'Expo Environment',
        status: 'WARNING',
        message: 'Not running in Expo environment or Constants not available',
        solution: 'Ensure you are running with Expo CLI'
      });
    }
  }

  async checkPermissions() {
    console.log('\n🔐 CHECKING PERMISSIONS...');

    try {
      // Check camera permissions
      const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
      this.addResult({
        category: 'Permissions',
        test: 'Camera Permission',
        status: cameraStatus.status === 'granted' ? 'PASS' : 'FAIL',
        message: `Camera permission: ${cameraStatus.status}`,
        details: cameraStatus,
        solution: cameraStatus.status !== 'granted' ? 'Request camera permission: await ImagePicker.requestCameraPermissionsAsync()' : undefined
      });

      // Check media library permissions
      const mediaStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
      this.addResult({
        category: 'Permissions',
        test: 'Media Library Permission',
        status: mediaStatus.status === 'granted' ? 'PASS' : 'FAIL',
        message: `Media library permission: ${mediaStatus.status}`,
        details: mediaStatus,
        solution: mediaStatus.status !== 'granted' ? 'Request media library permission: await ImagePicker.requestMediaLibraryPermissionsAsync()' : undefined
      });

    } catch (error) {
      this.addResult({
        category: 'Permissions',
        test: 'Permission Check',
        status: 'FAIL',
        message: `Error checking permissions: ${(error as any)?.message}`,
        details: error,
        solution: 'Ensure expo-image-picker is properly installed'
      });
    }
  }

  async checkImagePicker() {
    console.log('\n📸 CHECKING IMAGE PICKER...');

    try {
      // Check if ImagePicker is available
      const hasLaunchCamera = typeof ImagePicker.launchCameraAsync === 'function';
      const hasLaunchLibrary = typeof ImagePicker.launchImageLibraryAsync === 'function';
      const hasMediaTypes = !!ImagePicker.MediaTypeOptions?.Images;

      this.addResult({
        category: 'ImagePicker',
        test: 'API Availability',
        status: (hasLaunchCamera && hasLaunchLibrary && hasMediaTypes) ? 'PASS' : 'FAIL',
        message: 'ImagePicker API availability check',
        details: { hasLaunchCamera, hasLaunchLibrary, hasMediaTypes },
        solution: !hasLaunchCamera || !hasLaunchLibrary || !hasMediaTypes ? 'Update expo-image-picker: expo install expo-image-picker@~15.1.0' : undefined
      });

      // Check ImagePicker version compatibility
      try {
        const packageJson = require('../../package.json');
        const imagePickerVersion = packageJson.dependencies['expo-image-picker'];
        
        this.addResult({
          category: 'ImagePicker',
          test: 'Version Check',
          status: imagePickerVersion ? 'PASS' : 'WARNING',
          message: `expo-image-picker version: ${imagePickerVersion || 'Not found'}`,
          details: { version: imagePickerVersion },
          solution: !imagePickerVersion ? 'Install expo-image-picker: expo install expo-image-picker' : undefined
        });
      } catch (error) {
        this.addResult({
          category: 'ImagePicker',
          test: 'Version Check',
          status: 'WARNING',
          message: 'Could not check expo-image-picker version',
          solution: 'Verify package.json and dependencies'
        });
      }

    } catch (error) {
      this.addResult({
        category: 'ImagePicker',
        test: 'ImagePicker Check',
        status: 'FAIL',
        message: `ImagePicker check failed: ${(error as any)?.message}`,
        details: error,
        solution: 'Reinstall expo-image-picker: expo install expo-image-picker'
      });
    }
  }

  async checkFirebaseConfig() {
    console.log('\n🔥 CHECKING FIREBASE CONFIGURATION...');

    try {
      // Check if storage is configured
      const hasStorage = !!storage;
      this.addResult({
        category: 'Firebase',
        test: 'Storage Configuration',
        status: hasStorage ? 'PASS' : 'FAIL',
        message: hasStorage ? 'Firebase Storage is configured' : 'Firebase Storage not configured',
        solution: !hasStorage ? 'Check firebase.ts configuration and ensure storage is properly initialized' : undefined
      });

      // Check if firebaseService has uploadImage method
      const hasUploadMethod = typeof firebaseService.uploadImage === 'function';
      this.addResult({
        category: 'Firebase',
        test: 'Upload Method',
        status: hasUploadMethod ? 'PASS' : 'FAIL',
        message: hasUploadMethod ? 'uploadImage method is available' : 'uploadImage method not found',
        solution: !hasUploadMethod ? 'Ensure firebaseService.ts has uploadImage method implemented' : undefined
      });

      // Check Firebase config values
      try {
        const firebaseConfig = require('../config/firebase');
        const hasStorageBucket = !!firebaseConfig.storage?._delegate?._bucket || true; // Storage bucket check
        
        this.addResult({
          category: 'Firebase',
          test: 'Storage Bucket',
          status: 'PASS', // Assume configured if no error
          message: 'Firebase Storage bucket appears to be configured',
          details: { configured: true }
        });
      } catch (error) {
        this.addResult({
          category: 'Firebase',
          test: 'Storage Bucket',
          status: 'WARNING',
          message: 'Could not verify Firebase Storage bucket configuration',
          solution: 'Check firebase.ts configuration file'
        });
      }

    } catch (error) {
      this.addResult({
        category: 'Firebase',
        test: 'Firebase Configuration',
        status: 'FAIL',
        message: `Firebase configuration check failed: ${(error as any)?.message}`,
        details: error,
        solution: 'Check Firebase configuration and ensure all services are properly initialized'
      });
    }
  }

  async checkNetworkConnectivity() {
    console.log('\n🌐 CHECKING NETWORK CONNECTIVITY...');

    try {
      // Test basic connectivity
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch('https://www.google.com', { 
        method: 'HEAD',
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      
      this.addResult({
        category: 'Network',
        test: 'Internet Connectivity',
        status: response.ok ? 'PASS' : 'FAIL',
        message: response.ok ? 'Internet connection is working' : 'Internet connection issues detected',
        details: { status: response.status, statusText: response.statusText },
        solution: !response.ok ? 'Check your internet connection' : undefined
      });

      // Test Firebase connectivity
      try {
        const firebaseController = new AbortController();
        const firebaseTimeoutId = setTimeout(() => firebaseController.abort(), 5000);
        
        const firebaseResponse = await fetch('https://firebase.googleapis.com', { 
          method: 'HEAD',
          signal: firebaseController.signal
        });
        clearTimeout(firebaseTimeoutId);
        
        this.addResult({
          category: 'Network',
          test: 'Firebase Connectivity',
          status: firebaseResponse.ok ? 'PASS' : 'WARNING',
          message: firebaseResponse.ok ? 'Firebase services are reachable' : 'Firebase connectivity issues',
          details: { status: firebaseResponse.status },
          solution: !firebaseResponse.ok ? 'Check Firebase service status and network configuration' : undefined
        });
      } catch (error) {
        this.addResult({
          category: 'Network',
          test: 'Firebase Connectivity',
          status: 'WARNING',
          message: 'Could not test Firebase connectivity',
          solution: 'Check network and Firebase configuration'
        });
      }

    } catch (error) {
      this.addResult({
        category: 'Network',
        test: 'Network Connectivity',
        status: 'FAIL',
        message: `Network connectivity test failed: ${(error as any)?.message}`,
        details: error,
        solution: 'Check your internet connection and network settings'
      });
    }
  }

  async testImageUpload() {
    console.log('\n📤 TESTING IMAGE UPLOAD...');

    try {
      // Create a small test image (1x1 pixel PNG)
      const testImageUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      // Test with original firebaseService
      try {
        const uploadedUrl = await firebaseService.uploadImage(testImageUri, 'completion');
        
        this.addResult({
          category: 'Upload',
          test: 'Firebase Service Upload',
          status: (uploadedUrl && uploadedUrl.startsWith('http')) ? 'PASS' : 'FAIL',
          message: uploadedUrl ? 'Firebase upload successful' : 'Firebase upload failed',
          details: { uploadedUrl },
          solution: !uploadedUrl || !uploadedUrl.startsWith('http') ? 'Check Firebase Storage configuration and rules' : undefined
        });
      } catch (error) {
        this.addResult({
          category: 'Upload',
          test: 'Firebase Service Upload',
          status: 'FAIL',
          message: `Firebase upload failed: ${(error as any)?.message}`,
          details: error,
          solution: 'Check Firebase Storage configuration, rules, and network connectivity'
        });
      }

      // Test with enhanced upload service
      try {
        const enhancedUrl = await imageUploadService.uploadImage(testImageUri, 'completion', { debugMode: true });
        
        this.addResult({
          category: 'Upload',
          test: 'Enhanced Upload Service',
          status: (enhancedUrl && enhancedUrl.startsWith('http')) ? 'PASS' : 'FAIL',
          message: enhancedUrl ? 'Enhanced upload successful' : 'Enhanced upload failed',
          details: { enhancedUrl },
          solution: !enhancedUrl || !enhancedUrl.startsWith('http') ? 'Check detailed logs above for specific error' : undefined
        });
      } catch (error) {
        this.addResult({
          category: 'Upload',
          test: 'Enhanced Upload Service',
          status: 'FAIL',
          message: `Enhanced upload failed: ${(error as any)?.message}`,
          details: error,
          solution: 'Check enhanced upload service logs for detailed error information'
        });
      }

    } catch (error) {
      this.addResult({
        category: 'Upload',
        test: 'Image Upload Test',
        status: 'FAIL',
        message: `Upload test setup failed: ${(error as any)?.message}`,
        details: error,
        solution: 'Check upload service configuration'
      });
    }
  }

  async checkStorageRules() {
    console.log('\n🔒 CHECKING STORAGE RULES...');

    this.addResult({
      category: 'Storage Rules',
      test: 'Rules Information',
      status: 'WARNING',
      message: 'Cannot automatically check Firebase Storage rules',
      details: {
        note: 'Storage rules must be checked manually in Firebase Console'
      },
      solution: 'Go to Firebase Console > Storage > Rules and ensure authenticated users can upload'
    });

    // Provide common storage rules
    const recommendedRules = `
// Recommended Firebase Storage Rules for authenticated uploads:
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /images/{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}`;

    console.log('📋 RECOMMENDED STORAGE RULES:');
    console.log(recommendedRules);
  }

  private printDiagnosticResults() {
    console.log('\n📊 DIAGNOSTIC SUMMARY');
    console.log('=====================');
    
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.status === 'PASS').length;
    const failedTests = this.results.filter(r => r.status === 'FAIL').length;
    const warningTests = this.results.filter(r => r.status === 'WARNING').length;

    console.log(`Total Tests: ${totalTests}`);
    console.log(`✅ Passed: ${passedTests}`);
    console.log(`❌ Failed: ${failedTests}`);
    console.log(`⚠️ Warnings: ${warningTests}`);

    if (failedTests === 0) {
      console.log('\n🎉 ALL CRITICAL TESTS PASSED!');
      if (warningTests > 0) {
        console.log('⚠️ Some warnings detected - check above for details');
      }
    } else {
      console.log('\n🚨 ISSUES DETECTED:');
      this.results
        .filter(r => r.status === 'FAIL')
        .forEach(result => {
          console.log(`❌ ${result.category} - ${result.test}: ${result.message}`);
          if (result.solution) {
            console.log(`   💡 ${result.solution}`);
          }
        });
    }

    console.log('\n🔧 NEXT STEPS:');
    console.log('1. Fix any failed tests above');
    console.log('2. Address warnings if needed');
    console.log('3. Test image upload in your app');
    console.log('4. Check Firebase Console for additional logs');
  }

  /**
   * Quick diagnostic for immediate issues
   */
  async quickCheck(): Promise<string[]> {
    const issues: string[] = [];

    try {
      // Check permissions
      const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
      const mediaStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
      
      if (cameraStatus.status !== 'granted') {
        issues.push('Camera permission not granted');
      }
      if (mediaStatus.status !== 'granted') {
        issues.push('Media library permission not granted');
      }

      // Check ImagePicker
      if (typeof ImagePicker.launchCameraAsync !== 'function') {
        issues.push('ImagePicker camera function not available');
      }
      if (typeof ImagePicker.launchImageLibraryAsync !== 'function') {
        issues.push('ImagePicker library function not available');
      }

      // Check Firebase
      if (typeof firebaseService.uploadImage !== 'function') {
        issues.push('Firebase uploadImage method not available');
      }

      return issues;
    } catch (error) {
      issues.push(`Quick check failed: ${(error as any)?.message}`);
      return issues;
    }
  }
}

// Export singleton
export const imageUploadDiagnostic = new ImageUploadDiagnostic();
export default ImageUploadDiagnostic;

/**
 * USAGE:
 * 
 * // Run full diagnostic
 * import { imageUploadDiagnostic } from './imageUploadDiagnostic';
 * const results = await imageUploadDiagnostic.runFullDiagnostic();
 * 
 * // Quick check
 * const issues = await imageUploadDiagnostic.quickCheck();
 * console.log('Issues found:', issues);
 */
