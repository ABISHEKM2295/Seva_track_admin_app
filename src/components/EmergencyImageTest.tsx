/**
 * Emergency Image Upload Test Component
 * Add this to any screen to immediately test the fix
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { workingImageUpload } from '../services/workingImageUpload';
import { firebaseStorageTest } from '../services/firebaseStorageTest';

const EmergencyImageTest: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<string>('');

  const testFirebaseStorage = async () => {
    setTesting(true);
    setResult('Testing Firebase Storage...');
    
    try {
      const isWorking = await firebaseStorageTest.quickStorageTest();
      if (isWorking) {
        setResult('✅ Firebase Storage is working!');
      } else {
        setResult('❌ Firebase Storage failed - using fallback');
      }
    } catch (error) {
      setResult(`❌ Firebase test error: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testImageUpload = async () => {
    setTesting(true);
    setResult('Testing image upload...');
    
    try {
      // Request permissions
      const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
      const mediaPermission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (cameraPermission.status !== 'granted' || mediaPermission.status !== 'granted') {
        setResult('❌ Permissions not granted');
        setTesting(false);
        return;
      }

      // Launch camera
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        setResult('📸 Image captured, uploading...');
        
        // Upload using working service
        const uploadedUrl = await workingImageUpload.uploadImage(result.assets[0].uri, 'completion');
        
        if (uploadedUrl) {
          setResult(`✅ Upload successful!\nURL: ${uploadedUrl.substring(0, 50)}...`);
          Alert.alert('Success!', 'Image uploaded successfully!');
        } else {
          setResult('❌ Upload failed - no URL returned');
        }
      } else {
        setResult('📸 Camera canceled');
      }
    } catch (error) {
      setResult(`❌ Upload error: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testWithTestImage = async () => {
    setTesting(true);
    setResult('Testing with test image...');
    
    try {
      // Use a small test image
      const testImageUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      const uploadedUrl = await workingImageUpload.uploadImage(testImageUri, 'completion');
      
      if (uploadedUrl) {
        setResult(`✅ Test upload successful!\nURL: ${uploadedUrl}`);
        Alert.alert('Success!', 'Test image uploaded successfully!');
      } else {
        setResult('❌ Test upload failed');
      }
    } catch (error) {
      setResult(`❌ Test upload error: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>🚨 Emergency Image Upload Test</Text>
      
      <TouchableOpacity 
        style={[styles.button, styles.testButton]} 
        onPress={testFirebaseStorage}
        disabled={testing}
      >
        <Text style={styles.buttonText}>Test Firebase Storage</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.button, styles.uploadButton]} 
        onPress={testWithTestImage}
        disabled={testing}
      >
        <Text style={styles.buttonText}>Test Upload (Test Image)</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.button, styles.cameraButton]} 
        onPress={testImageUpload}
        disabled={testing}
      >
        <Text style={styles.buttonText}>Test Camera + Upload</Text>
      </TouchableOpacity>
      
      {testing && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Testing...</Text>
        </View>
      )}
      
      <View style={styles.resultContainer}>
        <Text style={styles.resultTitle}>Result:</Text>
        <Text style={styles.resultText}>{result || 'No test run yet'}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F0F0F0',
    margin: 10,
    borderRadius: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    color: '#333',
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
  uploadButton: {
    backgroundColor: '#34C759',
  },
  cameraButton: {
    backgroundColor: '#FF9500',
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
  resultContainer: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 15,
    marginTop: 20,
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  resultText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'monospace',
  },
});

export default EmergencyImageTest;
