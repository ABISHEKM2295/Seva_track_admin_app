/**
 * Production Photo Upload Component
 * No demo mode messages, proper admin visibility, clean UI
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
import { productionImageUpload } from '../services/productionImageUpload';

interface ProductionPhotoUploadProps {
  onPhotosSelected: (photos: string[]) => void;
  maxPhotos?: number;
  existingPhotos?: string[];
  title?: string;
  uploadType?: 'before' | 'after' | 'completion' | 'issue';
  taskId?: string;
  userInfo?: { name: string; department: string; id: string };
}

const ProductionPhotoUpload: React.FC<ProductionPhotoUploadProps> = ({
  onPhotosSelected,
  maxPhotos = 5,
  existingPhotos = [],
  title = 'Upload Photos',
  uploadType = 'completion',
  taskId,
  userInfo,
}) => {
  const [photos, setPhotos] = useState<string[]>(existingPhotos);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>('');

  const requestPermissions = async (): Promise<boolean> => {
    try {
      const cameraResult = await ImagePicker.requestCameraPermissionsAsync();
      const mediaResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (cameraResult.status !== 'granted' || mediaResult.status !== 'granted') {
        Alert.alert(
          'Permissions Required',
          'Please grant camera and media permissions to upload photos.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Grant Permissions', 
              onPress: async () => {
                await ImagePicker.requestCameraPermissionsAsync();
                await ImagePicker.requestMediaLibraryPermissionsAsync();
              }
            }
          ]
        );
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Permission request failed:', error);
      return false;
    }
  };

  const takePhoto = async () => {
    if (photos.length >= maxPhotos) {
      Alert.alert('Limit Reached', `You can only upload ${maxPhotos} photos`);
      return;
    }

    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) return;

      console.log('📸 Opening camera...');
      setUploadProgress('Opening camera...');
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]) {
        console.log('📸 Photo captured, uploading...');
        await uploadPhoto(result.assets[0].uri);
      } else {
        setUploadProgress('');
      }
    } catch (error) {
      console.error('📸 Camera error:', error);
      setUploadProgress('');
      Alert.alert('Camera Error', 'Failed to open camera. Please try again.');
    }
  };

  const pickFromGallery = async () => {
    if (photos.length >= maxPhotos) {
      Alert.alert('Limit Reached', `You can only upload ${maxPhotos} photos`);
      return;
    }

    try {
      const hasPermission = await requestPermissions();
      if (!hasPermission) return;

      console.log('📱 Opening gallery...');
      setUploadProgress('Opening gallery...');
      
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
          if (asset.uri && photos.length < maxPhotos) {
            await uploadPhoto(asset.uri);
          }
        }
      } else {
        setUploadProgress('');
      }
    } catch (error) {
      console.error('📱 Gallery error:', error);
      setUploadProgress('');
      Alert.alert('Gallery Error', 'Failed to open gallery. Please try again.');
    }
  };

  const uploadPhoto = async (uri: string) => {
    setUploading(true);
    setUploadProgress('Uploading photo...');
    
    try {
      console.log('📤 Starting upload...', uri.substring(0, 50));
      
      const result = await productionImageUpload.uploadImage(uri, uploadType, taskId, userInfo);
      
      if (result.success && result.url) {
        const newPhotos = [...photos, result.url];
        setPhotos(newPhotos);
        onPhotosSelected(newPhotos);
        
        console.log('✅ Upload successful:', result.url);
        
        // Show success message without demo mode text
        const successMessage = result.url.startsWith('http') ? 
          'Photo uploaded successfully!' : 
          'Photo saved and will be uploaded shortly.';
        
        Alert.alert('✅ Success', successMessage);
        setUploadProgress('Upload completed!');
        
        // Clear progress after 2 seconds
        setTimeout(() => setUploadProgress(''), 2000);
      } else {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (error) {
      console.error('📤 Upload error:', error);
      setUploadProgress('');
      Alert.alert(
        'Upload Error', 
        'Failed to upload photo. Please check your internet connection and try again.'
      );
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

  const canAddMore = photos.length < maxPhotos;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      
      {canAddMore && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity 
            style={[styles.button, styles.cameraButton, !canAddMore && styles.buttonDisabled]} 
            onPress={takePhoto}
            disabled={uploading || !canAddMore}
          >
            <Ionicons name="camera" size={24} color="white" />
            <Text style={styles.buttonText}>Take Photo</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.button, styles.galleryButton, !canAddMore && styles.buttonDisabled]} 
            onPress={pickFromGallery}
            disabled={uploading || !canAddMore}
          >
            <Ionicons name="images" size={24} color="white" />
            <Text style={styles.buttonText}>Gallery</Text>
          </TouchableOpacity>
        </View>
      )}

      {(uploading || uploadProgress) && (
        <View style={styles.uploadingContainer}>
          {uploading && <ActivityIndicator size="large" color="#007AFF" />}
          <Text style={styles.uploadingText}>
            {uploadProgress || 'Processing...'}
          </Text>
        </View>
      )}

      {photos.length > 0 && (
        <ScrollView horizontal style={styles.photosContainer} showsHorizontalScrollIndicator={false}>
          {photos.map((photo, index) => (
            <View key={index} style={styles.photoContainer}>
              <Image 
                source={{ uri: photo.startsWith('local://') ? photo.replace('local://', '') : photo }} 
                style={styles.photo} 
                onError={(error) => {
                  console.warn('Image load error:', error);
                }}
              />
              <TouchableOpacity
                style={styles.removeButton}
                onPress={() => removePhoto(index)}
              >
                <Ionicons name="close-circle" size={24} color="#FF3B30" />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>
      )}

      <View style={styles.statusContainer}>
        <Text style={styles.photoCount}>
          {photos.length} / {maxPhotos} photos
        </Text>
        {photos.length > 0 && (
          <Text style={styles.statusText}>
            ✅ Photos will be visible to department and municipality admins
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    borderWidth: 1,
    borderColor: '#E1E5E9',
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
  buttonDisabled: {
    opacity: 0.5,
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
    backgroundColor: '#F0F8FF',
    borderRadius: 8,
    marginBottom: 16,
  },
  uploadingText: {
    marginTop: 8,
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '500',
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
    backgroundColor: '#E1E5E9',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: 'white',
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  statusContainer: {
    marginTop: 8,
    alignItems: 'center',
  },
  photoCount: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  statusText: {
    fontSize: 12,
    color: '#34C759',
    marginTop: 4,
    textAlign: 'center',
  },
});

export default ProductionPhotoUpload;
