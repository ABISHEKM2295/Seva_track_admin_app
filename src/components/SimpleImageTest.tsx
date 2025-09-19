/**
 * Simple Image Upload Test - Quick verification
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
import { simpleImageUpload } from '../services/simpleImageUpload';
import * as ImagePicker from 'expo-image-picker';

const SimpleImageTest: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<string>('');

  const testImageUpload = async () => {
    setTesting(true);
    setResult('Testing image upload...');
    
    try {
      // Test with a simple image
      const testImageData = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      const uploadResult = await simpleImageUpload.uploadImage(testImageData, 'completion', 'test-task-123');
      
      if (uploadResult.success && uploadResult.url) {
        setResult(`✅ Upload successful!\nURL: ${uploadResult.url.substring(0, 80)}...`);
        Alert.alert('Success!', 'Image uploaded and stored in database successfully!');
      } else {
        setResult(`❌ Upload failed: ${uploadResult.error}`);
      }
    } catch (error) {
      setResult(`❌ Test failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const testCameraUpload = async () => {
    setTesting(true);
    setResult('Testing camera upload...');
    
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
        
        const uploadResult = await simpleImageUpload.uploadImage(result.assets[0].uri, 'completion', 'camera-test-123');
        
        if (uploadResult.success && uploadResult.url) {
          setResult(`✅ Camera upload successful!\nURL: ${uploadResult.url.substring(0, 80)}...`);
          Alert.alert('Success!', 'Camera image uploaded successfully!');
        } else {
          setResult(`❌ Camera upload failed: ${uploadResult.error}`);
        }
      } else {
        setResult('📸 Camera canceled');
      }
    } catch (error) {
      setResult(`❌ Camera test failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  const processLocalImages = async () => {
    setTesting(true);
    setResult('Processing local images...');
    
    try {
      await simpleImageUpload.processLocalImages();
      setResult('✅ Local images processed successfully');
      Alert.alert('Success!', 'Local images processed and uploaded!');
    } catch (error) {
      setResult(`❌ Processing failed: ${(error as any)?.message}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📤 Simple Image Upload Test</Text>
      
      <TouchableOpacity 
        style={[styles.button, styles.testButton]} 
        onPress={testImageUpload}
        disabled={testing}
      >
        <Text style={styles.buttonText}>Test Image Upload</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.button, styles.cameraButton]} 
        onPress={testCameraUpload}
        disabled={testing}
      >
        <Text style={styles.buttonText}>Test Camera Upload</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={[styles.button, styles.processButton]} 
        onPress={processLocalImages}
        disabled={testing}
      >
        <Text style={styles.buttonText}>Process Local Images</Text>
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
  cameraButton: {
    backgroundColor: '#34C759',
  },
  processButton: {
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

export default SimpleImageTest;
