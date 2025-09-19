import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  ActivityIndicator,
  Platform,
  Linking,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import firebaseService from '../services/firebaseService';
import { workingImageUpload } from '../services/workingImageUpload';
import { fixedImageUpload } from '../services/fixedImageUpload';
import { ultimateImageUpload } from '../services/ultimateImageUpload';

interface PhotoUploadProps {
  onPhotosSelected: (photos: string[]) => void;
  maxPhotos?: number;
  existingPhotos?: string[];
  title?: string;
  uploadType?: 'before' | 'after' | 'completion' | 'issue';
}

const PhotoUploadFixed: React.FC<PhotoUploadProps> = ({
  onPhotosSelected,
  maxPhotos = 5,
  existingPhotos = [],
  title = 'Upload Photos',
  uploadType = 'completion',
}) => {
  const [photos, setPhotos] = useState<string[]>(existingPhotos);
  const [uploading, setUploading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);
  const [debugMode, setDebugMode] = useState(true); // Enable for debugging

  const debugLog = (message: string, data?: any) => {
    if (debugMode) {
      console.log(`🔧 PhotoUpload [${uploadType}]: ${message}`, data || '');
    }
  };

  const requestPermissions = async (): Promise<boolean> => {
    try {
      debugLog('Requesting permissions...');
      
      // Request camera permission
      const cameraResult = await ImagePicker.requestCameraPermissionsAsync();
      debugLog('Camera permission result:', cameraResult);
      
      // Request media library permission
      const mediaResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      debugLog('Media library permission result:', mediaResult);
      
      if (cameraResult.status !== 'granted') {
        Alert.alert(
          '📸 Camera Permission Required',
          'This app needs camera access to take photos for task documentation. Please enable camera permission in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  Linking.openSettings();
                }
              }
            }
          ]
        );
        return false;
      }
      
      if (mediaResult.status !== 'granted') {
        Alert.alert(
          '📱 Media Library Permission Required',
          'This app needs access to your photo library to select images. Please enable photo library permission in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { 
              text: 'Open Settings', 
              onPress: () => {
                if (Platform.OS === 'ios') {
                  Linking.openURL('app-settings:');
                } else {
                  Linking.openSettings();
                }
              }
            }
          ]
        );
        return false;
      }
      
      debugLog('All permissions granted successfully');
      return true;
    } catch (error) {
      debugLog('Permission request error:', error);
      Alert.alert('Permission Error', 'Failed to request permissions. Please try again.');
      return false;
    }
  };

  const showImagePickerOptions = () => {
    debugLog('Showing image picker options');
    Alert.alert(
      'Select Photo',
      'Choose how you want to add a photo',
      [
        { text: 'Camera', onPress: takePhoto },
        { text: 'Gallery', onPress: pickFromGallery },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const takePhoto = async () => {
    debugLog('Starting camera capture...');
    
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      debugLog('Camera permission denied');
      return;
    }

    try {
      debugLog('Launching camera with options:', {
        mediaTypes: 'Images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: false,
      });

      debugLog('Camera result received:', {
        canceled: result.canceled,
        assetsLength: result.assets?.length || 0,
        firstAssetUri: result.assets?.[0]?.uri || 'none'
      });

      if (!result.canceled && result.assets && result.assets[0]?.uri) {
        debugLog('Photo captured successfully, starting upload...');
        await uploadPhoto(result.assets[0].uri);
      } else {
        debugLog('Camera operation canceled or no assets returned');
      }
    } catch (error) {
      debugLog('Camera error:', error);
      Alert.alert(
        'Camera Error', 
        `Failed to take photo: ${(error as any)?.message || 'Unknown error'}\n\nPlease try again or use the gallery option.`
      );
    }
  };

  const pickFromGallery = async () => {
    debugLog('Starting gallery selection...');
    
    const hasPermission = await requestPermissions();
    if (!hasPermission) {
      debugLog('Gallery permission denied');
      return;
    }

    try {
      const remainingSlots = Math.max(1, maxPhotos - photos.length);
      debugLog('Launching gallery with options:', {
        mediaTypes: 'Images',
        allowsEditing: true,
        allowsMultipleSelection: maxPhotos > 1,
        selectionLimit: remainingSlots,
      });
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        allowsMultipleSelection: maxPhotos > 1,
        selectionLimit: remainingSlots,
        base64: false,
      });

      debugLog('Gallery result received:', {
        canceled: result.canceled,
        assetsLength: result.assets?.length || 0,
      });

      if (!result.canceled && result.assets) {
        debugLog(`Processing ${result.assets.length} selected images...`);
        for (const asset of result.assets) {
          if (asset.uri) {
            debugLog('Uploading asset:', asset.uri);
            await uploadPhoto(asset.uri);
          }
        }
      } else {
        debugLog('Gallery selection canceled or no assets returned');
      }
    } catch (error) {
      debugLog('Gallery error:', error);
      Alert.alert(
        'Gallery Error', 
        `Failed to pick photo from gallery: ${(error as any)?.message || 'Unknown error'}\n\nPlease try again or use the camera option.`
      );
    }
  };

  const uploadPhoto = async (uri: string) => {
    if (photos.length >= maxPhotos) {
      Alert.alert('Limit Reached', `You can only upload ${maxPhotos} photos`);
      return;
    }

    if (!uri) {
      debugLog('Invalid URI provided for upload:', uri);
      Alert.alert('Error', 'Invalid image selected. Please try again.');
      return;
    }

    debugLog('Starting photo upload:', { uri, uploadType, currentPhotosCount: photos.length });
    setUploading(true);
    
    try {
      // Validate URI format
      if (!uri.startsWith('file://') && !uri.startsWith('content://') && !uri.startsWith('data:')) {
        throw new Error('Invalid image URI format');
      }

      debugLog('Calling ultimate image upload service...');
      const result = await ultimateImageUpload.uploadImage(uri, uploadType);
      debugLog('Upload completed:', result);
      
      if (result.success && result.url) {
        const newPhotos = [...photos, result.url];
        debugLog('Updating photos state:', { newPhotosCount: newPhotos.length });
        
        setPhotos(newPhotos);
        onPhotosSelected(newPhotos);
        
        const successMessage = result.isLocal ? 
          'Photo stored locally (will upload when connection improves)' : 
          'Photo uploaded successfully to Firebase!';
        
        Alert.alert('✅ Upload Success', successMessage);
      } else {
        throw new Error(result.error || 'Upload failed for unknown reason');
      }
      debugLog('Photo upload completed successfully');
      
    } catch (error) {
      debugLog('Upload error occurred:', error);
      const errorMessage = (error as any)?.message || 'Unknown error occurred';
      
      Alert.alert(
        'Upload Failed', 
        `⚠️ Your photo could not be uploaded: ${errorMessage}\n\nPossible causes:\n• Poor internet connection\n• Firebase Storage configuration issue\n• Invalid image format\n\nPlease check your connection and try again.`,
        [
          { text: 'OK', style: 'default' },
          { 
            text: 'Retry', 
            onPress: () => uploadPhoto(uri) 
          }
        ]
      );
    } finally {
      setUploading(false);
    }
  };

  const removePhoto = (index: number) => {
    debugLog('Removing photo at index:', index);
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
            debugLog('Photos after removal:', { newPhotosCount: newPhotos.length });
            setPhotos(newPhotos);
            onPhotosSelected(newPhotos);
          },
        },
      ]
    );
  };

  const viewPhoto = (photo: string) => {
    debugLog('Viewing photo:', photo);
    setSelectedPhoto(photo);
    setModalVisible(true);
  };

  return (
    <View style={styles.container}>
      <View style={styles.titleContainer}>
        <Text style={styles.title}>{title}</Text>
        {debugMode && (
          <TouchableOpacity 
            onPress={() => debugLog('Current state:', { photos, uploading, uploadType })}
            style={styles.debugButton}
          >
            <Text style={styles.debugButtonText}>🔧</Text>
          </TouchableOpacity>
        )}
      </View>
      
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photosContainer}>
        {photos.map((photo, index) => (
          <View key={index} style={styles.photoWrapper}>
            <TouchableOpacity onPress={() => viewPhoto(photo)}>
              <Image source={{ uri: photo }} style={styles.photo} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.removeButton}
              onPress={() => removePhoto(index)}
            >
              <Ionicons name="close-circle" size={24} color="#FF6B6B" />
            </TouchableOpacity>
          </View>
        ))}
        
        {photos.length < maxPhotos && (
          <TouchableOpacity
            style={[styles.addButton, uploading && styles.addButtonDisabled]}
            onPress={showImagePickerOptions}
            disabled={uploading}
          >
            {uploading ? (
              <View style={styles.uploadingContainer}>
                <ActivityIndicator size="small" color="#007AFF" />
                <Text style={styles.uploadingText}>Uploading...</Text>
              </View>
            ) : (
              <>
                <Ionicons name="camera" size={32} color="#007AFF" />
                <Text style={styles.addButtonText}>Add Photo</Text>
              </>
            )}
          </TouchableOpacity>
        )}
      </ScrollView>
      
      <Text style={styles.helperText}>
        {photos.length}/{maxPhotos} photos • Tap to view, tap X to remove
      </Text>

      {debugMode && (
        <Text style={styles.debugText}>
          Debug: {uploadType} | Photos: {photos.length} | Uploading: {uploading ? 'Yes' : 'No'}
        </Text>
      )}

      {/* Photo Viewer Modal */}
      <Modal
        visible={modalVisible}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalContainer}>
          <TouchableOpacity
            style={styles.modalBackground}
            onPress={() => setModalVisible(false)}
          >
            <View style={styles.modalContent}>
              {selectedPhoto && (
                <Image source={{ uri: selectedPhoto }} style={styles.fullPhoto} />
              )}
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setModalVisible(false)}
              >
                <Ionicons name="close" size={30} color="#FFF" />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  titleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    flex: 1,
  },
  debugButton: {
    padding: 4,
  },
  debugButtonText: {
    fontSize: 16,
  },
  photosContainer: {
    flexDirection: 'row',
  },
  photoWrapper: {
    position: 'relative',
    marginRight: 12,
  },
  photo: {
    width: 80,
    height: 80,
    borderRadius: 8,
    backgroundColor: '#F0F0F0',
  },
  removeButton: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: '#FFF',
    borderRadius: 12,
  },
  addButton: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#007AFF',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
  },
  addButtonDisabled: {
    opacity: 0.6,
    borderColor: '#CCC',
  },
  uploadingContainer: {
    alignItems: 'center',
  },
  uploadingText: {
    fontSize: 10,
    color: '#007AFF',
    marginTop: 4,
  },
  addButtonText: {
    fontSize: 12,
    color: '#007AFF',
    marginTop: 4,
    textAlign: 'center',
  },
  helperText: {
    fontSize: 12,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  debugText: {
    fontSize: 10,
    color: '#999',
    marginTop: 4,
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
  },
  modalBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    position: 'relative',
    width: '90%',
    height: '70%',
  },
  fullPhoto: {
    width: '100%',
    height: '100%',
    resizeMode: 'contain',
  },
  closeButton: {
    position: 'absolute',
    top: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 20,
    padding: 8,
  },
});

export default PhotoUploadFixed;
