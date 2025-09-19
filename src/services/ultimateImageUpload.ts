/**
 * ULTIMATE IMAGE UPLOAD SERVICE
 * Complete solution for all image upload issues
 * Handles authentication, permissions, and fallbacks
 */

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { storage, auth } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
  isLocal?: boolean;
}

class UltimateImageUpload {
  private isInitialized = false;
  private authPromise: Promise<boolean> | null = null;

  /**
   * Initialize the service - ensure authentication and permissions
   */
  async initialize(): Promise<boolean> {
    if (this.isInitialized) {
      return true;
    }

    try {
      console.log('🚀 UltimateImageUpload: Initializing...');
      
      // Step 1: Ensure permissions
      await this.ensurePermissions();
      
      // Step 2: Ensure authentication
      await this.ensureAuthentication();
      
      this.isInitialized = true;
      console.log('✅ UltimateImageUpload: Initialization complete');
      return true;
    } catch (error) {
      console.error('❌ UltimateImageUpload: Initialization failed:', error);
      return false;
    }
  }

  /**
   * Ensure all required permissions are granted
   */
  private async ensurePermissions(): Promise<void> {
    console.log('📱 Checking permissions...');
    
    try {
      // Check current permissions
      const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
      const mediaStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
      
      console.log('📱 Current permissions:', { 
        camera: cameraStatus.status, 
        media: mediaStatus.status 
      });
      
      // Request permissions if not granted
      if (cameraStatus.status !== 'granted') {
        console.log('📱 Requesting camera permission...');
        const newCameraStatus = await ImagePicker.requestCameraPermissionsAsync();
        if (newCameraStatus.status !== 'granted') {
          throw new Error('Camera permission is required for photo upload');
        }
      }
      
      if (mediaStatus.status !== 'granted') {
        console.log('📱 Requesting media library permission...');
        const newMediaStatus = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (newMediaStatus.status !== 'granted') {
          throw new Error('Media library permission is required for photo upload');
        }
      }
      
      console.log('✅ All permissions granted');
    } catch (error) {
      console.error('❌ Permission error:', error);
      throw error;
    }
  }

  /**
   * Ensure Firebase authentication
   */
  private async ensureAuthentication(): Promise<boolean> {
    if (this.authPromise) {
      return this.authPromise;
    }

    this.authPromise = new Promise<boolean>((resolve, reject) => {
      console.log('🔐 Checking Firebase authentication...');
      
      // Check if already authenticated
      if (auth.currentUser) {
        console.log('✅ Already authenticated:', auth.currentUser.uid);
        resolve(true);
        return;
      }

      console.log('🔐 Authenticating with Firebase...');
      
      // Set up auth state listener
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        if (user) {
          console.log('✅ Authentication successful:', user.uid);
          unsubscribe();
          resolve(true);
        }
      });

      // Sign in anonymously
      signInAnonymously(auth)
        .then(() => {
          console.log('🔐 Anonymous sign-in initiated...');
        })
        .catch((error) => {
          console.error('❌ Authentication failed:', error);
          unsubscribe();
          reject(error);
        });

      // Timeout after 15 seconds
      setTimeout(() => {
        if (!auth.currentUser) {
          console.error('❌ Authentication timeout');
          unsubscribe();
          reject(new Error('Authentication timeout'));
        }
      }, 15000);
    });

    return this.authPromise;
  }

  /**
   * Upload image with complete error handling
   */
  async uploadImage(imageUri: string, type: 'before' | 'after' | 'completion' | 'issue'): Promise<UploadResult> {
    console.log('📤 UltimateImageUpload: Starting upload...', { 
      uri: imageUri.substring(0, 50) + '...', 
      type 
    });

    try {
      // Initialize if not done
      const initialized = await this.initialize();
      if (!initialized) {
        throw new Error('Service initialization failed');
      }

      // Validate input
      if (!imageUri) {
        throw new Error('Image URI is required');
      }

      if (!type) {
        throw new Error('Upload type is required');
      }

      // Try Firebase upload
      const firebaseResult = await this.tryFirebaseUpload(imageUri, type);
      if (firebaseResult.success) {
        return firebaseResult;
      }

      // Fallback to local storage
      console.log('⚠️ Firebase upload failed, using local fallback...');
      const localResult = await this.storeLocally(imageUri, type);
      return localResult;

    } catch (error) {
      console.error('❌ UltimateImageUpload: Upload failed:', error);
      
      // Last resort - store locally
      try {
        const localResult = await this.storeLocally(imageUri, type);
        return localResult;
      } catch (localError) {
        console.error('❌ Local storage also failed:', localError);
        return {
          success: false,
          error: `Upload failed: ${(error as any)?.message}`,
        };
      }
    }
  }

  /**
   * Try uploading to Firebase Storage
   */
  private async tryFirebaseUpload(imageUri: string, type: string): Promise<UploadResult> {
    try {
      console.log('🔥 Attempting Firebase Storage upload...');
      
      // Fetch image data
      const response = await fetch(imageUri);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();
      console.log('📦 Image blob prepared:', { size: blob.size, type: blob.type });

      // Create storage reference
      const fileName = `${type}_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
      const storagePath = `images/${fileName}`;
      const storageRef = ref(storage, storagePath);

      console.log('📁 Storage reference created:', storagePath);

      // Upload with retry logic
      let lastError: any = null;
      const maxAttempts = 3;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          console.log(`⬆️ Upload attempt ${attempt}/${maxAttempts}...`);
          
          const uploadResult = await uploadBytes(storageRef, blob, {
            contentType: blob.type || 'image/jpeg'
          });
          
          console.log('✅ Upload completed, getting download URL...');
          const downloadURL = await getDownloadURL(uploadResult.ref);
          
          console.log('✅ Firebase upload successful:', downloadURL);
          
          // Store success record
          await this.recordSuccess(imageUri, downloadURL, type);
          
          return {
            success: true,
            url: downloadURL,
            isLocal: false
          };
          
        } catch (error) {
          lastError = error;
          console.error(`❌ Upload attempt ${attempt} failed:`, error);
          
          if (attempt < maxAttempts) {
            const delay = 1000 * attempt; // Increasing delay
            console.log(`⏳ Waiting ${delay}ms before retry...`);
            await new Promise(resolve => setTimeout(resolve, delay));
          }
        }
      }

      throw lastError || new Error('All upload attempts failed');
      
    } catch (error) {
      console.error('❌ Firebase upload failed:', error);
      return {
        success: false,
        error: `Firebase upload failed: ${(error as any)?.message}`
      };
    }
  }

  /**
   * Store image locally as fallback
   */
  private async storeLocally(imageUri: string, type: string): Promise<UploadResult> {
    try {
      console.log('💾 Storing image locally...');
      
      const localKey = `local_image_${type}_${Date.now()}_${Math.random().toString(36).substring(7)}`;
      const localData = {
        uri: imageUri,
        type,
        timestamp: Date.now(),
        status: 'local_fallback',
        needsUpload: true
      };

      await AsyncStorage.setItem(localKey, JSON.stringify(localData));
      
      // Queue for retry
      await this.queueForRetry(imageUri, type, localKey);
      
      const localUrl = `local://${localKey}`;
      console.log('✅ Image stored locally:', localUrl);
      
      return {
        success: true,
        url: localUrl,
        isLocal: true
      };
      
    } catch (error) {
      console.error('❌ Local storage failed:', error);
      return {
        success: false,
        error: `Local storage failed: ${(error as any)?.message}`
      };
    }
  }

  /**
   * Record successful upload
   */
  private async recordSuccess(originalUri: string, firebaseUrl: string, type: string): Promise<void> {
    try {
      const successKey = `upload_success_${Date.now()}`;
      await AsyncStorage.setItem(successKey, JSON.stringify({
        originalUri,
        firebaseUrl,
        type,
        timestamp: Date.now(),
        status: 'uploaded'
      }));
    } catch (error) {
      console.warn('⚠️ Failed to record success:', error);
    }
  }

  /**
   * Queue failed upload for retry
   */
  private async queueForRetry(imageUri: string, type: string, localKey: string): Promise<void> {
    try {
      const queueKey = 'ultimate_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      queue.push({
        uri: imageUri,
        type,
        localKey,
        timestamp: Date.now(),
        attempts: 0
      });

      await AsyncStorage.setItem(queueKey, JSON.stringify(queue));
      console.log('📋 Queued for retry:', { queueLength: queue.length });
    } catch (error) {
      console.warn('⚠️ Failed to queue for retry:', error);
    }
  }

  /**
   * Process retry queue
   */
  async processRetryQueue(): Promise<{ processed: number; succeeded: number; failed: number }> {
    console.log('🔄 Processing retry queue...');
    
    try {
      const queueKey = 'ultimate_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      if (queue.length === 0) {
        console.log('📋 Retry queue is empty');
        return { processed: 0, succeeded: 0, failed: 0 };
      }

      let succeeded = 0;
      let failed = 0;
      const remaining = [];

      for (const item of queue) {
        try {
          console.log('🔄 Retrying upload:', item.localKey);
          const result = await this.uploadImage(item.uri, item.type);
          
          if (result.success && result.url && result.url.startsWith('http')) {
            succeeded++;
            console.log('✅ Retry successful');
            
            // Update local storage with Firebase URL
            await AsyncStorage.setItem(item.localKey, JSON.stringify({
              uri: item.uri,
              type: item.type,
              firebaseUrl: result.url,
              timestamp: Date.now(),
              status: 'uploaded_on_retry'
            }));
          } else {
            throw new Error('Retry failed');
          }
        } catch (error) {
          failed++;
          item.attempts = (item.attempts || 0) + 1;
          
          // Keep in queue if less than 5 attempts
          if (item.attempts < 5) {
            remaining.push(item);
          }
          
          console.log('❌ Retry failed:', { error: (error as any)?.message, attempts: item.attempts });
        }
      }

      // Update queue
      await AsyncStorage.setItem(queueKey, JSON.stringify(remaining));
      
      const result = { processed: queue.length, succeeded, failed };
      console.log('📊 Retry queue processed:', result);
      return result;
    } catch (error) {
      console.error('❌ Error processing retry queue:', error);
      return { processed: 0, succeeded: 0, failed: 0 };
    }
  }

  /**
   * Get actual image URL (resolve local references)
   */
  async getActualImageUrl(url: string): Promise<string> {
    try {
      if (url.startsWith('local://')) {
        const key = url.replace('local://', '');
        const data = await AsyncStorage.getItem(key);
        
        if (data) {
          const imageData = JSON.parse(data);
          return imageData.firebaseUrl || imageData.uri;
        }
      }
      
      return url;
    } catch (error) {
      console.error('❌ Error resolving image URL:', error);
      return url;
    }
  }

  /**
   * Get service status
   */
  async getStatus(): Promise<{
    initialized: boolean;
    authenticated: boolean;
    permissionsGranted: boolean;
    queuedUploads: number;
  }> {
    try {
      // Check authentication
      const authenticated = !!auth.currentUser;
      
      // Check permissions
      const cameraStatus = await ImagePicker.getCameraPermissionsAsync();
      const mediaStatus = await ImagePicker.getMediaLibraryPermissionsAsync();
      const permissionsGranted = cameraStatus.status === 'granted' && mediaStatus.status === 'granted';
      
      // Check queue
      const queueKey = 'ultimate_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      return {
        initialized: this.isInitialized,
        authenticated,
        permissionsGranted,
        queuedUploads: queue.length
      };
    } catch (error) {
      console.error('❌ Error getting status:', error);
      return {
        initialized: false,
        authenticated: false,
        permissionsGranted: false,
        queuedUploads: 0
      };
    }
  }

  /**
   * Reset service (for debugging)
   */
  async reset(): Promise<void> {
    try {
      console.log('🔄 Resetting UltimateImageUpload service...');
      
      this.isInitialized = false;
      this.authPromise = null;
      
      // Sign out if authenticated
      if (auth.currentUser) {
        await auth.signOut();
      }
      
      console.log('✅ Service reset complete');
    } catch (error) {
      console.error('❌ Error resetting service:', error);
    }
  }
}

// Export singleton instance
export const ultimateImageUpload = new UltimateImageUpload();
export default UltimateImageUpload;
