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
import { ultimateImageUpload } from '../services/ultimateImageUpload';

interface PhotoUploadProps {
  onPhotosSelected: (photos: string[]) => void;
  maxPhotos?: number;
  existingPhotos?: string[];
  title?: string;
  uploadType?: 'before' | 'after' | 'completion' | 'issue';
}

const PhotoUpload: React.FC<PhotoUploadProps> = ({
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

  const requestPermissions = async () => {
    try {
      const { status: cameraStatus } = await ImagePicker.requestCameraPermissionsAsync();
      const { status: mediaStatus } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (cameraStatus !== 'granted') {
        Alert.alert(
          '📸 Camera Permission Required',
          'This app needs camera access to take before and after photos for civic issue documentation. Please enable camera permission in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              // On Android, this will open app settings
              // On iOS, this will open general settings
              if (Platform.OS === 'ios') {
                Linking.openURL('app-settings:');
              } else {
                Linking.openSettings();
              }
            }}
          ]
        );
        return false;
      }
      
      if (mediaStatus !== 'granted') {
        Alert.alert(
          '📱 Media Library Permission Required',
          'This app needs access to your photo library to select images for civic issue reports. Please enable photo library permission in your device settings.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: () => {
              if (Platform.OS === 'ios') {
                Linking.openURL('app-settings:');
              } else {
                Linking.openSettings();
              }
            }}
          ]
        );
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('Permission request error:', error);
      Alert.alert('Error', 'Failed to request permissions. Please try again.');
      return false;
    }
  };

  const showImagePickerOptions = () => {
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
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      console.log('📸 Launching camera...');
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: false, // Don't include base64 to reduce memory usage
      });

      console.log('📸 Camera result:', result);

      if (!result.canceled && result.assets && result.assets[0]) {
        console.log('📸 Photo captured, uploading...');
        await uploadPhoto(result.assets[0].uri);
      } else {
        console.log('📸 Camera canceled or no assets');
      }
    } catch (error) {
      console.error('📸 Camera error:', error);
      Alert.alert('Camera Error', `Failed to take photo: ${(error as any)?.message || 'Unknown error'}`);
    }
  };

  const pickFromGallery = async () => {
    const hasPermission = await requestPermissions();
    if (!hasPermission) return;

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        allowsMultipleSelection: maxPhotos > 1,
        selectionLimit: Math.max(1, maxPhotos - photos.length),
        base64: false, // Don't include base64 to reduce memory usage
      });

      if (!result.canceled && result.assets) {
        for (const asset of result.assets) {
          if (asset.uri) {
            await uploadPhoto(asset.uri);
          }
        }
      }
    } catch (error) {
      console.error('📱 Gallery error:', error);
      Alert.alert('Gallery Error', `Failed to pick photo from gallery: ${(error as any)?.message || 'Unknown error'}`);
    }
  };

  const uploadPhoto = async (uri: string) => {
    if (photos.length >= maxPhotos) {
      Alert.alert('Limit Reached', `You can only upload ${maxPhotos} photos`);
      return;
    }

    if (!uri) {
      Alert.alert('Error', 'Invalid image selected. Please try again.');
      return;
    }

    setUploading(true);
    try {
      console.log('📤 PhotoUpload: Starting upload with UltimateImageUpload...', uri.substring(0, 50));
      
      // Use the ultimate image upload service
      const result = await ultimateImageUpload.uploadImage(uri, uploadType);
      console.log('📤 PhotoUpload: Upload result:', result);
      
      if (result.success && result.url) {
        const newPhotos = [...photos, result.url];
        setPhotos(newPhotos);
        onPhotosSelected(newPhotos);
        
        const successMessage = result.isLocal ? 
          'Photo stored locally (will upload when connection improves)' : 
          'Photo uploaded successfully to Firebase!';
        
        Alert.alert('✅ Upload Success', successMessage);
      } else {
        throw new Error(result.error || 'Upload failed for unknown reason');
      }
    } catch (error) {
      console.error('📤 PhotoUpload: Upload error:', error);
      const errorMessage = (error as any)?.message || 'Unknown error occurred';
      Alert.alert('Upload Failed', `⚠️ Your photo could not be uploaded: ${errorMessage}\n\nPlease check your permissions and internet connection.`);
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

  const viewPhoto = (photo: string) => {
    setSelectedPhoto(photo);
    setModalVisible(true);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      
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
            style={styles.addButton}
            onPress={showImagePickerOptions}
            disabled={uploading}
          >
            {uploading ? (
              <ActivityIndicator size="small" color="#007AFF" />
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
        {photos.length}/{maxPhotos} photos • Tap to view, hold to remove
      </Text>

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
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#003366',
    marginBottom: 12,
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

export default PhotoUpload;
