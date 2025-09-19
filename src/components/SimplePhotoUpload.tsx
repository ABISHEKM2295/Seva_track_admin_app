/**
 * Simple Photo Upload Component - No Auth Issues, Direct Upload
 * Works in demo mode and ensures database storage
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { simpleImageUpload } from '../services/simpleImageUpload';

interface SimplePhotoUploadProps {
  onPhotosSelected: (photos: string[]) => void;
  maxPhotos?: number;
  existingPhotos?: string[];
  title?: string;
  uploadType?: 'before' | 'after' | 'completion' | 'issue';
  taskId?: string;
}

const SimplePhotoUpload: React.FC<SimplePhotoUploadProps> = ({
  onPhotosSelected,
  maxPhotos = 5,
  existingPhotos = [],
  title = 'Upload Photos',
  uploadType = 'completion',
  taskId,
}) => {
  const [photos, setPhotos] = useState<string[]>(existingPhotos);
  const [uploading, setUploading] = useState(false);

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const cameraResult = await ImagePicker.requestCameraPermissionsAsync();
      const mediaResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      return cameraResult.status === 'granted' && mediaResult.status === 'granted';
    } catch (error) {
      console.warn('Permission request failed:', error);
      return false;
    }
  };

  const takePhoto = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permissions Required', 'Please grant camera and media permissions to take photos.');
        return;
      }

      console.log('📸 Opening camera...');
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        console.log('📸 Photo captured, uploading...');
        await uploadPhoto(result.assets[0].uri);
      }
    } catch (error) {
      console.error('📸 Camera error:', error);
      Alert.alert('Camera Error', 'Failed to take photo. Please try again.');
    }
  };

  const pickFromGallery = async () => {
    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permissions Required', 'Please grant media permissions to select photos.');
        return;
      }

      console.log('📱 Opening gallery...');
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        allowsMultipleSelection: maxPhotos > 1,
        selectionLimit: Math.max(1, maxPhotos - photos.length),
      });

      if (!result.canceled && result.assets) {
        console.log('📱 Photos selected, uploading...');
        for (const asset of result.assets) {
          if (asset.uri) {
            await uploadPhoto(asset.uri);
          }
        }
      }
    } catch (error) {
      console.error('📱 Gallery error:', error);
      Alert.alert('Gallery Error', 'Failed to select photos. Please try again.');
    }
  };

  const uploadPhoto = async (uri: string) => {
    if (photos.length >= maxPhotos) {
      Alert.alert('Limit Reached', `You can only upload ${maxPhotos} photos`);
      return;
    }

    setUploading(true);
    try {
      console.log('📤 Starting upload...', uri.substring(0, 50));
      
      const result = await simpleImageUpload.uploadImage(uri, uploadType, taskId);
      
      if (result.success && result.url) {
        const newPhotos = [...photos, result.url];
        setPhotos(newPhotos);
        onPhotosSelected(newPhotos);
        
        console.log('✅ Upload successful:', result.url);
        Alert.alert('✅ Success', 'Photo uploaded successfully!');
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('📤 Upload error:', error);
      Alert.alert('Upload Error', 'Failed to upload photo. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (index: number) => {
    Alert.alert(
      'Remove Photo',
      'Are you sure you want to remove this photo?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => {
            const newPhotos = photos.filter((_, i) => i !== index);
            setPhotos(newPhotos);
            onPhotosSelected(newPhotos);
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      
      <View style={styles.buttonContainer}>
        <TouchableOpacity 
          style={[styles.button, styles.cameraButton]} 
          onPress={takePhoto}
          disabled={uploading || photos.length >= maxPhotos}
        >
          <Ionicons name="camera" size={24} color="white" />
          <Text style={styles.buttonText}>Take Photo</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.galleryButton]} 
          onPress={pickFromGallery}
          disabled={uploading || photos.length >= maxPhotos}
        >
          <Ionicons name="images" size={24} color="white" />
          <Text style={styles.buttonText}>Gallery</Text>
        </TouchableOpacity>
      </View>

      {uploading && (
        <View style={styles.uploadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.uploadingText}>Uploading photo...</Text>
        </View>
      )}

      <ScrollView horizontal style={styles.photosContainer} showsHorizontalScrollIndicator={false}>
        {photos.map((photo, index) => (
          <View key={index} style={styles.photoContainer}>
            <Image source={{ uri: photo }} style={styles.photo} />
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => removePhoto(index)}
            >
              <Ionicons name="close-circle" size={24} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <Text style={styles.photoCount}>
        {photos.length} / {maxPhotos} photos
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  cameraButton: {
    backgroundColor: '#007AFF',
  },
  galleryButton: {
    backgroundColor: '#34C759',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadingContainer: {
    alignItems: 'center',
    padding: 16,
  },
  uploadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#666',
  },
  photosContainer: {
    marginVertical: 8,
  },
  photoContainer: {
    position: 'relative',
    marginRight: 12,
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  photoCount: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default SimplePhotoUpload;
