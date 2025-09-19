/**
 * ULTIMATE IMAGE UPLOAD TEST COMPONENT
 * Complete testing for all image upload functionality
 */

import React, { useState, useEffect } from 'react';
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
import { ultimateImageUpload } from '../services/ultimateImageUpload';
import { auth } from '../config/firebase';

interface TestResult {
  test: string;
  status: 'PASS' | 'FAIL' | 'WARNING' | 'INFO';
  message: string;
  details?: any;
}

const UltimateImageTest: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [serviceStatus, setServiceStatus] = useState<any>(null);

  useEffect(() => {
    loadServiceStatus();
  }, []);

  const loadServiceStatus = async () => {
    try {
      const status = await ultimateImageUpload.getStatus();
      setServiceStatus(status);
    } catch (error) {
      console.error('Error loading service status:', error);
    }
  };

  const addResult = (result: TestResult) => {
    setResults(prev => [...prev, result]);
    const icons = {
      'PASS': '✅',
      'FAIL': '❌',
      'WARNING': '⚠️',
      'INFO': 'ℹ️'
    };
    console.log(`${icons[result.status]} ${result.test}: ${result.message}`);
  };

  const runCompleteTest = async () => {
    setTesting(true);
    setResults([]);
    
    console.log('🚀 ULTIMATE IMAGE UPLOAD TEST STARTING');
    console.log('=====================================');

    try {
      // Test 1: Service Status
      await testServiceStatus();
      
      // Test 2: Service Initialization
      await testServiceInitialization();
      
      // Test 3: Permissions
      await testPermissions();
      
      // Test 4: Authentication
      await testAuthentication();
      
      // Test 5: Test Image Upload
      await testImageUpload();
      
      // Test 6: Camera Test (if user wants)
      // await testCameraUpload(); // Commented out to avoid interrupting flow
      
      // Test 7: Retry Queue
      await testRetryQueue();

      // Final summary
      showTestSummary();
      
    } catch (error) {
      addResult({
        test: 'Test Process',
        status: 'FAIL',
        message: `Test process failed: ${(error as any)?.message}`,
        details: error
      });
    } finally {
      setTesting(false);
      await loadServiceStatus(); // Refresh status
    }
  };

  const testServiceStatus = async () => {
    console.log('\n📊 Testing Service Status...');
    
    try {
      const status = await ultimateImageUpload.getStatus();
      
      addResult({
        test: 'Service Status',
        status: 'INFO',
        message: `Initialized: ${status.initialized}, Auth: ${status.authenticated}, Permissions: ${status.permissionsGranted}, Queue: ${status.queuedUploads}`,
        details: status
      });
      
      setServiceStatus(status);
    } catch (error) {
      addResult({
        test: 'Service Status',
        status: 'FAIL',
        message: `Status check failed: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testServiceInitialization = async () => {
    console.log('\n🚀 Testing Service Initialization...');
    
    try {
      const initialized = await ultimateImageUpload.initialize();
      
      addResult({
        test: 'Service Initialization',
        status: initialized ? 'PASS' : 'FAIL',
        message: initialized ? 'Service initialized successfully' : 'Service initialization failed',
        details: { initialized }
      });
    } catch (error) {
      addResult({
        test: 'Service Initialization',
        status: 'FAIL',
        message: `Initialization failed: ${(error as any)?.message}`,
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
        test: 'Current Permissions',
        status: (cameraStatus.status === 'granted' && mediaStatus.status === 'granted') ? 'PASS' : 'WARNING',
        message: `Camera: ${cameraStatus.status}, Media: ${mediaStatus.status}`,
        details: { camera: cameraStatus, media: mediaStatus }
      });
      
      // Request if needed
      if (cameraStatus.status !== 'granted' || mediaStatus.status !== 'granted') {
        const newCameraStatus = await ImagePicker.requestCameraPermissionsAsync();
        const newMediaStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
        
        addResult({
          test: 'Permission Request',
          status: (newCameraStatus.status === 'granted' && newMediaStatus.status === 'granted') ? 'PASS' : 'FAIL',
          message: `After request - Camera: ${newCameraStatus.status}, Media: ${newMediaStatus.status}`,
          details: { camera: newCameraStatus, media: newMediaStatus }
        });
      }
    } catch (error) {
      addResult({
        test: 'Permissions Test',
        status: 'FAIL',
        message: `Permission test failed: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testAuthentication = async () => {
    console.log('\n🔐 Testing Authentication...');
    
    try {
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
        
        // Test authentication through service
        try {
          await ultimateImageUpload.reset(); // Reset to test fresh auth
          const initialized = await ultimateImageUpload.initialize();
          
          const newUser = auth.currentUser;
          addResult({
            test: 'Service Authentication',
            status: newUser ? 'PASS' : 'FAIL',
            message: newUser ? 
              `Service authenticated user: ${newUser.uid}` : 
              'Service authentication failed',
            details: { initialized, user: newUser?.uid }
          });
        } catch (authError) {
          addResult({
            test: 'Service Authentication',
            status: 'FAIL',
            message: `Service auth failed: ${(authError as any)?.message}`,
            details: authError
          });
        }
      }
    } catch (error) {
      addResult({
        test: 'Authentication Test',
        status: 'FAIL',
        message: `Auth test failed: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testImageUpload = async () => {
    console.log('\n📤 Testing Image Upload...');
    
    try {
      // Create test image
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      console.log('📤 Uploading test image...');
      const result = await ultimateImageUpload.uploadImage(testImageData, 'completion');
      
      if (result.success && result.url) {
        const isFirebase = result.url.startsWith('http');
        const isLocal = result.url.startsWith('local://');
        
        addResult({
          test: 'Test Image Upload',
          status: 'PASS',
          message: isFirebase ? 
            'Upload successful (Firebase)' : 
            isLocal ? 
              'Upload successful (Local fallback)' : 
              'Upload successful (Unknown type)',
          details: { 
            url: result.url.substring(0, 100) + '...', 
            isFirebase, 
            isLocal, 
            isLocalFallback: result.isLocal 
          }
        });
      } else {
        addResult({
          test: 'Test Image Upload',
          status: 'FAIL',
          message: `Upload failed: ${result.error}`,
          details: result
        });
      }
    } catch (error) {
      addResult({
        test: 'Test Image Upload',
        status: 'FAIL',
        message: `Upload test failed: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testCameraUpload = async () => {
    console.log('\n📸 Testing Camera Upload...');
    
    try {
      Alert.alert(
        'Camera Test',
        'This will open the camera to test real image upload. Continue?',
        [
          { text: 'Skip', style: 'cancel' },
          { 
            text: 'Test Camera', 
            onPress: async () => {
              try {
                const result = await ImagePicker.launchCameraAsync({
                  mediaTypes: ImagePicker.MediaTypeOptions.Images,
                  allowsEditing: true,
                  aspect: [4, 3],
                  quality: 0.8,
                });

                if (!result.canceled && result.assets?.[0]) {
                  const uploadResult = await ultimateImageUpload.uploadImage(result.assets[0].uri, 'completion');
                  
                  addResult({
                    test: 'Camera Upload',
                    status: uploadResult.success ? 'PASS' : 'FAIL',
                    message: uploadResult.success ? 
                      'Camera upload successful' : 
                      `Camera upload failed: ${uploadResult.error}`,
                    details: uploadResult
                  });
                } else {
                  addResult({
                    test: 'Camera Upload',
                    status: 'WARNING',
                    message: 'Camera test canceled',
                  });
                }
              } catch (error) {
                addResult({
                  test: 'Camera Upload',
                  status: 'FAIL',
                  message: `Camera test failed: ${(error as any)?.message}`,
                  details: error
                });
              }
            }
          }
        ]
      );
    } catch (error) {
      addResult({
        test: 'Camera Upload',
        status: 'FAIL',
        message: `Camera test setup failed: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const testRetryQueue = async () => {
    console.log('\n🔄 Testing Retry Queue...');
    
    try {
      const queueResult = await ultimateImageUpload.processRetryQueue();
      
      addResult({
        test: 'Retry Queue',
        status: 'INFO',
        message: `Processed: ${queueResult.processed}, Succeeded: ${queueResult.succeeded}, Failed: ${queueResult.failed}`,
        details: queueResult
      });
    } catch (error) {
      addResult({
        test: 'Retry Queue',
        status: 'FAIL',
        message: `Queue test failed: ${(error as any)?.message}`,
        details: error
      });
    }
  };

  const showTestSummary = () => {
    const passed = results.filter(r => r.status === 'PASS').length;
    const failed = results.filter(r => r.status === 'FAIL').length;
    const warnings = results.filter(r => r.status === 'WARNING').length;
    const info = results.filter(r => r.status === 'INFO').length;
    
    console.log('\n📊 TEST SUMMARY');
    console.log('===============');
    console.log(`✅ Passed: ${passed}`);
    console.log(`❌ Failed: ${failed}`);
    console.log(`⚠️ Warnings: ${warnings}`);
    console.log(`ℹ️ Info: ${info}`);
    
    Alert.alert(
      'Test Summary',
      `✅ Passed: ${passed}\n❌ Failed: ${failed}\n⚠️ Warnings: ${warnings}\nℹ️ Info: ${info}\n\n${failed === 0 ? '🎉 All critical tests passed!' : '⚠️ Some tests failed - check console for details'}`
    );
  };

  const clearResults = () => {
    setResults([]);
  };

  const resetService = async () => {
    try {
      await ultimateImageUpload.reset();
      await loadServiceStatus();
      Alert.alert('Success', 'Service reset successfully');
    } catch (error) {
      Alert.alert('Error', `Failed to reset service: ${(error as any)?.message}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🚀 Ultimate Image Upload Test</Text>
      
      {serviceStatus && (
        <View style={styles.statusContainer}>
          <Text style={styles.statusTitle}>Service Status:</Text>
          <Text style={styles.statusText}>
            🔧 Initialized: {serviceStatus.initialized ? '✅' : '❌'}
          </Text>
          <Text style={styles.statusText}>
            🔐 Authenticated: {serviceStatus.authenticated ? '✅' : '❌'}
          </Text>
          <Text style={styles.statusText}>
            📱 Permissions: {serviceStatus.permissionsGranted ? '✅' : '❌'}
          </Text>
          <Text style={styles.statusText}>
            📋 Queued: {serviceStatus.queuedUploads}
          </Text>
        </View>
      )}
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.testButton]} 
          onPress={runCompleteTest}
          disabled={testing}
        >
          <Text style={styles.buttonText}>
            {testing ? 'Running Tests...' : 'Run Complete Test'}
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.resetButton]} 
          onPress={resetService}
          disabled={testing}
        >
          <Text style={styles.buttonText}>Reset Service</Text>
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
          <Text style={styles.loadingText}>Running comprehensive tests...</Text>
        </View>
      )}
      
      <ScrollView style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {results.map((result, index) => {
          const icons = {
            'PASS': '✅',
            'FAIL': '❌',
            'WARNING': '⚠️',
            'INFO': 'ℹ️'
          };
          return (
            <View key={index} style={styles.resultItem}>
              <Text style={styles.resultText}>
                {icons[result.status]} {result.test}: {result.message}
              </Text>
            </View>
          );
        })}
        {results.length === 0 && (
          <Text style={styles.noResultsText}>
            No test results yet. Run the complete test above.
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
    fontSize: 22,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
  },
  statusContainer: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
    padding: 15,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#2196F3',
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  statusText: {
    fontSize: 14,
    marginBottom: 4,
    color: '#333',
    fontFamily: 'monospace',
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
  testButton: {
    backgroundColor: '#007AFF',
  },
  resetButton: {
    backgroundColor: '#FF9500',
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
    maxHeight: 300,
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

export default UltimateImageTest;
