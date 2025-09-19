/**
 * Comprehensive Diagnostic Component
 * Tests all aspects of image upload to identify the exact issue
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { fixedImageUpload } from '../services/fixedImageUpload';
import { auth, storage } from '../config/firebase';
import firebaseService from '../services/firebaseService';

interface DiagnosticResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'WARNING';
  message: string;
  details?: any;
}

const ComprehensiveDiagnostic: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<DiagnosticResult[]>([]);

  const addResult = (result: DiagnosticResult) => {
    setResults(prev => [...prev, result]);
    const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⚠️';
    console.log(`${icon} ${result.test}: ${result.message}`);
  };

  const runComprehensiveDiagnostic = async () => {
    setTesting(true);
    setResults([]);
    
    console.log('🔍 STARTING COMPREHENSIVE DIAGNOSTIC');
    console.log('=====================================');

    try {
      // Test 1: Check Firebase Configuration
      await testFirebaseConfig();
      
      // Test 2: Check Authentication
      await testAuthentication();
      
      // Test 3: Check Permissions
      await testPermissions();
      
      // Test 4: Test Image Picker
      await testImagePicker();
      
      // Test 5: Test Firebase Storage Direct
      await testFirebaseStorageDirect();
      
      // Test 6: Test Fixed Upload Service
      await testFixedUploadService();
      
      // Test 7: Test Original Firebase Service
      await testOriginalFirebaseService();

      console.log('🎉 Diagnostic completed!');
      
    } catch (error) {
      addResult({
        test: 'Diagnostic Process',
        status: 'FAIL',
        message: `Diagnostic failed: ${(error as any)?.message}`,
        details: error
      });
    } finally {
      setTesting(false);
    }
  };

  const testFirebaseConfig = async () => {
    console.log('\n📋 Testing Firebase Configuration...');
    
    try {
      // Check if Firebase services are initialized
      const hasAuth = !!auth;
      const hasStorage = !!storage;
      
      addResult({
        test: 'Firebase Services',
        status: (hasAuth && hasStorage) ? 'PASS' : 'FAIL',
        message: hasAuth && hasStorage ? 'Firebase services initialized' : 'Firebase services not initialized',
        details: { hasAuth, hasStorage }
      });

      // Check storage configuration
      if (hasStorage) {
        addResult({
          test: 'Storage Configuration',
          status: 'PASS',
          message: 'Firebase Storage is configured',
          details: { 
            app: storage.app.name,
            bucket: storage._delegate?._bucket || 'configured'
          }
        });
      }
    } catch (error) {
      addResult({
        test: 'Firebase Configuration',
        status: 'FAIL',
        message: `Configuration error: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testAuthentication = async () => {
    console.log('\n🔐 Testing Authentication...');
    
    try {
      // Check current auth state
      const currentUser = auth.currentUser;
      
      if (currentUser) {
        addResult({
          test: 'Current Authentication',
          status: 'PASS',
          message: `User authenticated: ${currentUser.uid}`,
          details: { uid: currentUser.uid, isAnonymous: currentUser.isAnonymous }
        });
      } else {
        addResult({
          test: 'Current Authentication',
          status: 'WARNING',
          message: 'No user currently authenticated',
        });
        
        // Test authentication with fixed service
        try {
          const authStatus = await fixedImageUpload.checkAuthStatus();
          if (!authStatus.authenticated) {
            console.log('🔐 Attempting authentication...');
            await fixedImageUpload.forceReauth();
            
            const newAuthStatus = await fixedImageUpload.checkAuthStatus();
            addResult({
              test: 'Fixed Service Authentication',
              status: newAuthStatus.authenticated ? 'PASS' : 'FAIL',
              message: newAuthStatus.authenticated ? 
                `Authentication successful: ${newAuthStatus.uid}` : 
                'Authentication failed',
              details: newAuthStatus
            });
          }
        } catch (authError) {
          addResult({
            test: 'Fixed Service Authentication',
            status: 'FAIL',
            message: `Authentication failed: ${(authError as any)?.message}`,
            details: authError
          });
        }
      }
    } catch (error) {
      addResult({
        test: 'Authentication Test',
        status: 'FAIL',
        message: `Auth test error: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testPermissions = async () => {
    console.log('\n📱 Testing Permissions...');
    
    try {
      const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
      const mediaStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
      
      addResult({
        test: 'Camera Permission',
        status: cameraStatus.status === 'granted' ? 'PASS' : 'FAIL',
        message: `Camera permission: ${cameraStatus.status}`,
        details: cameraStatus
      });
      
      addResult({
        test: 'Media Library Permission',
        status: mediaStatus.status === 'granted' ? 'PASS' : 'FAIL',
        message: `Media library permission: ${mediaStatus.status}`,
        details: mediaStatus
      });
      
      // Request permissions if not granted
      if (cameraStatus.status !== 'granted' || mediaStatus.status !== 'granted') {
        console.log('📱 Requesting permissions...');
        const newCameraStatus = await ImagePicker.requestCameraPermissionsAsync();
        const newMediaStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        addResult({
          test: 'Permission Request',
          status: (newCameraStatus.status === 'granted' && newMediaStatus.status === 'granted') ? 'PASS' : 'FAIL',
          message: 'Permission request completed',
          details: { camera: newCameraStatus.status, media: newMediaStatus.status }
        });
      }
    } catch (error) {
      addResult({
        test: 'Permissions Test',
        status: 'FAIL',
        message: `Permission test error: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testImagePicker = async () => {
    console.log('\n📸 Testing ImagePicker...');
    
    try {
      const hasLaunchCamera = typeof ImagePicker.launchCameraAsync === 'function';
      const hasLaunchLibrary = typeof ImagePicker.launchImageLibraryAsync === 'function';
      const hasMediaTypes = !!ImagePicker.MediaTypeOptions?.Images;
      
      addResult({
        test: 'ImagePicker API',
        status: (hasLaunchCamera && hasLaunchLibrary && hasMediaTypes) ? 'PASS' : 'FAIL',
        message: 'ImagePicker API availability',
        details: { hasLaunchCamera, hasLaunchLibrary, hasMediaTypes }
      });
    } catch (error) {
      addResult({
        test: 'ImagePicker Test',
        status: 'FAIL',
        message: `ImagePicker test error: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testFirebaseStorageDirect = async () => {
    console.log('\n🔥 Testing Firebase Storage Direct...');
    
    try {
      // Import Firebase Storage functions
      const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
      
      // Create test image
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      const response = await fetch(testImageData);
      const blob = await response.blob();
      
      // Create storage reference
      const fileName = `diagnostic_test_${Date.now()}.png`;
      const storageRef = ref(storage, `images/${fileName}`);
      
      // Upload
      console.log('⬆️ Uploading test image to Firebase Storage...');
      const uploadResult = await uploadBytes(storageRef, blob);
      const downloadURL = await getDownloadURL(uploadResult.ref);
      
      addResult({
        test: 'Firebase Storage Direct',
        status: 'PASS',
        message: 'Direct Firebase Storage upload successful',
        details: { downloadURL, fileName }
      });
      
    } catch (error) {
      addResult({
        test: 'Firebase Storage Direct',
        status: 'FAIL',
        message: `Direct storage upload failed: ${(error as any)?.message}`,
        details: { 
          error,
          code: (error as any)?.code,
          serverResponse: (error as any)?.serverResponse
        }
      });
    }
  };

  const testFixedUploadService = async () => {
    console.log('\n🛠️ Testing Fixed Upload Service...');
    
    try {
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      console.log('🛠️ Calling fixed upload service...');
      const uploadedUrl = await fixedImageUpload.uploadImage(testImageData, 'completion');
      
      const isHttpUrl = uploadedUrl.startsWith('http');
      const isLocalUrl = uploadedUrl.startsWith('local://');
      
      addResult({
        test: 'Fixed Upload Service',
        status: (isHttpUrl || isLocalUrl) ? 'PASS' : 'FAIL',
        message: isHttpUrl ? 
          'Fixed service upload successful (Firebase)' : 
          isLocalUrl ? 
            'Fixed service stored locally (Firebase failed)' : 
            'Fixed service failed',
        details: { uploadedUrl: uploadedUrl.substring(0, 100), isHttpUrl, isLocalUrl }
      });
      
    } catch (error) {
      addResult({
        test: 'Fixed Upload Service',
        status: 'FAIL',
        message: `Fixed service error: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testOriginalFirebaseService = async () => {
    console.log('\n🔄 Testing Original Firebase Service...');
    
    try {
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      console.log('🔄 Calling original Firebase service...');
      const uploadedUrl = await firebaseService.uploadImage(testImageData, 'completion');
      
      addResult({
        test: 'Original Firebase Service',
        status: uploadedUrl.startsWith('http') ? 'PASS' : 'FAIL',
        message: uploadedUrl.startsWith('http') ? 
          'Original service upload successful' : 
          'Original service failed',
        details: { uploadedUrl: uploadedUrl.substring(0, 100) }
      });
      
    } catch (error) {
      addResult({
        test: 'Original Firebase Service',
        status: 'FAIL',
        message: `Original service error: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const clearResults = () => {
    setResults([]);
  };

  const showSummary = () => {
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    const warnings = results.filter(r => r.status === 'WARNING').length;
    
    Alert.alert(
      'Diagnostic Summary',
      `✅ Passed: ${passed}\n❌ Failed: ${failed}\n⚠️ Warnings: ${warnings}\n\nCheck console for detailed results.`
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🔍 Comprehensive Image Upload Diagnostic</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.diagnosticButton]} 
          onPress={runComprehensiveDiagnostic}
          disabled={testing}
        >
          <Text style={styles.buttonText}>
            {testing ? 'Running Diagnostic...' : 'Run Full Diagnostic'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.summaryButton]} 
          onPress={showSummary}
          disabled={testing || results.length === 0}
        >
          <Text style={styles.buttonText}>Show Summary</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.clearButton]} 
          onPress={clearResults}
          disabled={testing}
        >
          <Text style={styles.buttonText}>Clear Results</Text>
        </TouchableOpacity>
      </View>
      
      {testing && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Running comprehensive diagnostic...</Text>
        </View>
      )}
      
      <ScrollView style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Diagnostic Results:</Text>
        {results.map((result, index) => {
          const icon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⚠️';
          return (
            <View key={index} style={styles.resultItem}>
              <Text style={styles.resultText}>
                {icon} {result.test}: {result.message}
              </Text>
            </View>
          );
        })}
        {results.length === 0 && (
          <Text style={styles.noResultsText}>
            No diagnostic results yet. Run the diagnostic above.
          </Text>
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#F5F5F5',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  button: {
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
  },
  diagnosticButton: {
    backgroundColor: '#007AFF',
  },
  summaryButton: {
    backgroundColor: '#34C759',
  },
  clearButton: {
    backgroundColor: '#8E8E93',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#666',
  },
  resultsContainer: {
    flex: 1,
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 15,
    maxHeight: 400,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  resultItem: {
    marginBottom: 8,
    padding: 8,
    backgroundColor: '#F8F9FA',
    borderRadius: 4,
  },
  resultText: {
    fontSize: 12,
    color: '#333',
    fontFamily: 'monospace',
  },
  noResultsText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 20,
  },
});

export default ComprehensiveDiagnostic;
