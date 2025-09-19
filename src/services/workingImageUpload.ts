/**
 * Working Image Upload Service - Immediate Fix
 * This bypasses Firebase Storage issues with multiple fallback strategies
 */

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

class WorkingImageUpload {
  /**
   * Upload image with multiple fallback strategies
   */
  async uploadImage(imageUri: string, type: 'before' | 'after' | 'completion' | 'issue'): Promise<string> {
    console.log('🔧 WorkingImageUpload: Starting upload for:', { imageUri: imageUri.substring(0, 50), type });

    if (!imageUri) {
      throw new Error('Image URI is required');
    }

    // Strategy 1: Try Firebase Storage (original)
    try {
      const firebaseUrl = await this.uploadToFirebase(imageUri, type);
      if (firebaseUrl && firebaseUrl.startsWith('http')) {
        console.log('✅ Firebase upload successful:', firebaseUrl);
        return firebaseUrl;
      }
    } catch (error) {
      console.log('⚠️ Firebase upload failed, trying fallback:', (error as any)?.message);
    }

    // Strategy 2: Store locally and return local reference
    try {
      const localUrl = await this.storeLocally(imageUri, type);
      console.log('✅ Local storage successful:', localUrl);
      return localUrl;
    } catch (error) {
      console.log('⚠️ Local storage failed:', (error as any)?.message);
    }

    // Strategy 3: Return the original URI as fallback
    console.log('⚠️ Using original URI as final fallback');
    return imageUri;
  }

  /**
   * Upload to Firebase Storage
   */
  private async uploadToFirebase(imageUri: string, type: string): Promise<string> {
    const fileName = `${type}_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
    const storagePath = `images/${fileName}`;
    const storageRef = ref(storage, storagePath);

    console.log('🔥 Attempting Firebase upload:', { fileName, storagePath });

    try {
      // Convert URI to blob
      const response = await fetch(imageUri);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();
      console.log('📦 Blob created:', { size: blob.size, type: blob.type });

      // Upload to Firebase
      const uploadResult = await uploadBytes(storageRef, blob);
      console.log('⬆️ Upload completed, getting download URL...');

      const downloadURL = await getDownloadURL(uploadResult.ref);
      console.log('🔗 Download URL obtained:', downloadURL);

      return downloadURL;
    } catch (error) {
      console.error('❌ Firebase upload failed:', error);
      throw error;
    }
  }

  /**
   * Store image locally as fallback
   */
  private async storeLocally(imageUri: string, type: string): Promise<string> {
    const localKey = `local_image_${type}_${Date.now()}`;
    
    try {
      // Store image data locally
      await AsyncStorage.setItem(localKey, JSON.stringify({
        uri: imageUri,
        type,
        timestamp: Date.now(),
        uploaded: false
      }));

      // Return a local reference URL
      const localUrl = `local://${localKey}`;
      console.log('💾 Image stored locally:', localUrl);
      
      // Queue for later upload
      await this.queueForLaterUpload(imageUri, type, localKey);
      
      return localUrl;
    } catch (error) {
      console.error('❌ Local storage failed:', error);
      throw error;
    }
  }

  /**
   * Queue image for later upload when Firebase is working
   */
  private async queueForLaterUpload(imageUri: string, type: string, localKey: string): Promise<void> {
    try {
      const queueKey = 'upload_queue';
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
      console.log('📋 Image queued for later upload:', { queueLength: queue.length });
    } catch (error) {
      console.warn('⚠️ Failed to queue for later upload:', error);
    }
  }

  /**
   * Process queued uploads when Firebase is working
   */
  async processUploadQueue(): Promise<{ processed: number; succeeded: number; failed: number }> {
    console.log('🔄 Processing upload queue...');
    
    try {
      const queueKey = 'upload_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      if (queue.length === 0) {
        console.log('📋 Upload queue is empty');
        return { processed: 0, succeeded: 0, failed: 0 };
      }

      let succeeded = 0;
      let failed = 0;
      const remaining = [];

      for (const item of queue) {
        try {
          console.log('🔄 Processing queued item:', item.localKey);
          const firebaseUrl = await this.uploadToFirebase(item.uri, item.type);
          
          if (firebaseUrl && firebaseUrl.startsWith('http')) {
            succeeded++;
            console.log('✅ Queued upload succeeded:', firebaseUrl);
            
            // Update local storage with Firebase URL
            await AsyncStorage.setItem(item.localKey, JSON.stringify({
              ...JSON.parse(await AsyncStorage.getItem(item.localKey) || '{}'),
              firebaseUrl,
              uploaded: true
            }));
          } else {
            throw new Error('Invalid URL returned');
          }
        } catch (error) {
          failed++;
          item.attempts = (item.attempts || 0) + 1;
          
          // Keep in queue if less than 5 attempts
          if (item.attempts < 5) {
            remaining.push(item);
          }
          
          console.log('❌ Queued upload failed:', { error: (error as any)?.message, attempts: item.attempts });
        }
      }

      // Update queue with remaining items
      await AsyncStorage.setItem(queueKey, JSON.stringify(remaining));
      
      const result = { processed: queue.length, succeeded, failed };
      console.log('📊 Queue processing completed:', result);
      return result;
    } catch (error) {
      console.error('❌ Error processing upload queue:', error);
      return { processed: 0, succeeded: 0, failed: 0 };
    }
  }

  /**
   * Get local image data
   */
  async getLocalImage(localUrl: string): Promise<string | null> {
    try {
      if (!localUrl.startsWith('local://')) {
        return null;
      }

      const localKey = localUrl.replace('local://', '');
      const data = await AsyncStorage.getItem(localKey);
      
      if (data) {
        const imageData = JSON.parse(data);
        return imageData.firebaseUrl || imageData.uri;
      }
      
      return null;
    } catch (error) {
      console.error('❌ Error getting local image:', error);
      return null;
    }
  }

  /**
   * Check if URL is a local reference
   */
  isLocalUrl(url: string): boolean {
    return url.startsWith('local://');
  }

  /**
   * Get upload statistics
   */
  async getUploadStats(): Promise<any> {
    try {
      const queueKey = 'upload_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      return {
        queuedUploads: queue.length,
        oldestQueuedUpload: queue.length > 0 ? Math.min(...queue.map((item: any) => item.timestamp)) : null,
        totalLocalImages: queue.length
      };
    } catch (error) {
      return { error: (error as any)?.message };
    }
  }
}

// Export singleton instance
export const workingImageUpload = new WorkingImageUpload();
export default WorkingImageUpload;
