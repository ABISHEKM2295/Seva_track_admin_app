/**
 * Quick Image Upload Tester Component
 * Add this to any screen to test image upload functionality
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { imageUploadService } from '../services/imageUploadService';
import { imageUploadDiagnostic } from '../services/imageUploadDiagnostic';
import firebaseService from '../services/firebaseService';

const ImageUploadTester: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<string[]>([]);

  const addResult = (message: string) => {
    setResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
    console.log('🧪 Test:', message);
  };

  const runDiagnostic = async () => {
    setTesting(true);
    setResults([]);
    
    try {
      addResult('Starting comprehensive diagnostic...');
      const diagnosticResults = await imageUploadDiagnostic.runFullDiagnostic();
      
      const failed = diagnosticResults.filter(r => r.status === 'FAIL');
      const warnings = diagnosticResults.filter(r => r.status === 'WARNING');
      
      addResult(`Diagnostic completed: ${failed.length} failures, ${warnings.length} warnings`);
      
      if (failed.length > 0) {
        failed.forEach(result => {
          addResult(`❌ ${result.category} - ${result.test}: ${result.message}`);
        });
      } else {
        addResult('✅ All critical tests passed!');
      }
    } catch (error) {
      addResult(`❌ Diagnostic failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testPermissions = async () => {
    setTesting(true);
    addResult('Testing permissions...');
    
    try {
      const cameraResult = await ImagePicker.requestCameraPermissionsAsync();
      const mediaResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      addResult(`Camera permission: ${cameraResult.status}`);
      addResult(`Media permission: ${mediaResult.status}`);
      
      if (cameraResult.status === 'granted' && mediaResult.status === 'granted') {
        addResult('✅ All permissions granted');
      } else {
        addResult('❌ Permissions not granted - this will cause upload failures');
      }
    } catch (error) {
      addResult(`❌ Permission test failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testImagePicker = async () => {
    setTesting(true);
    addResult('Testing image picker...');
    
    try {
      // Test camera
      addResult('Testing camera launch...');
      const cameraResult = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: false,
      });
      
      if (!cameraResult.canceled && cameraResult.assets?.[0]) {
        addResult('✅ Camera test successful - image captured');
        
        // Test upload
        addResult('Testing image upload...');
        const uploadedUrl = await imageUploadService.uploadImage(
          cameraResult.assets[0].uri, 
          'completion',
          { debugMode: true }
        );
        
        if (uploadedUrl && uploadedUrl.startsWith('http')) {
          addResult('✅ Upload successful!');
          addResult(`URL: ${uploadedUrl.substring(0, 50)}...`);
        } else {
          addResult('❌ Upload failed - invalid URL returned');
        }
      } else {
        addResult('Camera test canceled or no image captured');
      }
    } catch (error) {
      addResult(`❌ Image picker/upload test failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testFirebaseUpload = async () => {
    setTesting(true);
    addResult('Testing Firebase upload with test image...');
    
    try {
      // Create a small test image
      const testImageUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      // Test original Firebase service
      addResult('Testing original firebaseService...');
      const originalUrl = await firebaseService.uploadImage(testImageUri, 'completion');
      
      if (originalUrl && originalUrl.startsWith('http')) {
        addResult('✅ Original Firebase service working');
      } else {
        addResult('❌ Original Firebase service failed');
      }
      
      // Test enhanced service
      addResult('Testing enhanced imageUploadService...');
      const enhancedUrl = await imageUploadService.uploadImage(testImageUri, 'completion', {
        debugMode: true,
        maxRetries: 2
      });
      
      if (enhancedUrl && enhancedUrl.startsWith('http')) {
        addResult('✅ Enhanced upload service working');
      } else {
        addResult('❌ Enhanced upload service failed');
      }
      
    } catch (error) {
      addResult(`❌ Firebase upload test failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const clearResults = () => {
    setResults([]);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🧪 Image Upload Tester</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.diagnosticButton]} 
          onPress={runDiagnostic}
          disabled={testing}
        >
          <Text style={styles.buttonText}>Run Full Diagnostic</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.permissionButton]} 
          onPress={testPermissions}
          disabled={testing}
        >
          <Text style={styles.buttonText}>Test Permissions</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.uploadButton]} 
          onPress={testFirebaseUpload}
          disabled={testing}
        >
          <Text style={styles.buttonText}>Test Firebase Upload</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.cameraButton]} 
          onPress={testImagePicker}
          disabled={testing}
        >
          <Text style={styles.buttonText}>Test Camera + Upload</Text>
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
          <Text style={styles.loadingText}>Testing...</Text>
        </View>
      )}
      
      <ScrollView style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results:</Text>
        {results.map((result, index) => (
          <Text key={index} style={styles.resultText}>
            {result}
          </Text>
        ))}
        {results.length === 0 && (
          <Text style={styles.noResultsText}>
            No test results yet. Run a test above to see results.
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
    fontSize: 24,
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
  permissionButton: {
    backgroundColor: '#34C759',
  },
  uploadButton: {
    backgroundColor: '#FF9500',
  },
  cameraButton: {
    backgroundColor: '#5856D6',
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
  resultText: {
    fontSize: 12,
    marginBottom: 5,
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

export default ImageUploadTester;
