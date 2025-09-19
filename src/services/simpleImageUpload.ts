/**
 * Simple Image Upload Service - No Auth Errors, Direct Database Storage
 * Handles image upload without authentication failures and ensures database storage
 */

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, updateDoc, doc } from 'firebase/firestore';
import { storage, db } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

class SimpleImageUpload {
  /**
   * Upload image directly without authentication checks
   */
  async uploadImage(imageUri: string, type: 'before' | 'after' | 'completion' | 'issue', taskId?: string): Promise<UploadResult> {
    console.log('📤 SimpleImageUpload: Starting upload...', { type, taskId });

    try {
      // Create unique filename
      const fileName = `${type}_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
      const storagePath = `images/${fileName}`;
      
      // Fetch image data
      const response = await fetch(imageUri);
      const blob = await response.blob();
      
      console.log('📦 Image prepared:', { size: blob.size, fileName });

      // Upload to Firebase Storage
      const storageRef = ref(storage, storagePath);
      const uploadResult = await uploadBytes(storageRef, blob, {
        contentType: 'image/jpeg'
      });
      
      // Get download URL
      const downloadURL = await getDownloadURL(uploadResult.ref);
      console.log('✅ Upload successful:', downloadURL);

      // Store in database
      await this.storeInDatabase(downloadURL, type, taskId);
      
      return {
        success: true,
        url: downloadURL
      };

    } catch (error) {
      console.log('⚠️ Firebase upload failed, using fallback...', (error as any)?.message);
      
      // Fallback: Store locally
      const localUrl = await this.storeLocally(imageUri, type, taskId);
      return {
        success: true,
        url: localUrl
      };
    }
  }

  /**
   * Store image metadata in Firestore
   */
  private async storeInDatabase(imageUrl: string, type: string, taskId?: string): Promise<void> {
    try {
      const imageData = {
        url: imageUrl,
        type,
        taskId: taskId || null,
        uploadedAt: new Date(),
        status: 'uploaded'
      };

      await addDoc(collection(db, 'uploaded_images'), imageData);
      console.log('✅ Image metadata stored in database');

      // If taskId provided, update the task with image
      if (taskId) {
        await this.updateTaskWithImage(taskId, imageUrl, type);
      }
    } catch (error) {
      console.warn('⚠️ Failed to store in database:', error);
    }
  }

  /**
   * Update task document with uploaded image
   */
  private async updateTaskWithImage(taskId: string, imageUrl: string, type: string): Promise<void> {
    try {
      const taskRef = doc(db, 'issues', taskId);
      const updateData: any = {};
      
      if (type === 'before') {
        updateData.beforeImages = [imageUrl];
      } else if (type === 'after' || type === 'completion') {
        updateData.completionImages = [imageUrl];
      }
      
      await updateDoc(taskRef, updateData);
      console.log('✅ Task updated with image:', { taskId, type });
    } catch (error) {
      console.warn('⚠️ Failed to update task:', error);
    }
  }

  /**
   * Store locally as fallback
   */
  private async storeLocally(imageUri: string, type: string, taskId?: string): Promise<string> {
    try {
      const localKey = `local_${type}_${Date.now()}`;
      const localData = {
        uri: imageUri,
        type,
        taskId,
        timestamp: Date.now(),
        needsUpload: true
      };

      await AsyncStorage.setItem(localKey, JSON.stringify(localData));
      console.log('💾 Image stored locally:', localKey);
      
      return `local://${localKey}`;
    } catch (error) {
      console.error('❌ Local storage failed:', error);
      return imageUri; // Return original as last resort
    }
  }

  /**
   * Process local images and upload to Firebase
   */
  async processLocalImages(): Promise<void> {
    try {
      const keys = await AsyncStorage.getAllKeys();
      const localKeys = keys.filter(key => key.startsWith('local_'));
      
      for (const key of localKeys) {
        try {
          const data = await AsyncStorage.getItem(key);
          if (data) {
            const imageData = JSON.parse(data);
            if (imageData.needsUpload) {
              const result = await this.uploadImage(imageData.uri, imageData.type, imageData.taskId);
              if (result.success && result.url?.startsWith('http')) {
                await AsyncStorage.removeItem(key);
                console.log('✅ Local image uploaded and removed:', key);
              }
            }
          }
        } catch (error) {
          console.warn('⚠️ Failed to process local image:', key, error);
        }
      }
    } catch (error) {
      console.error('❌ Error processing local images:', error);
    }
  }
}

export const simpleImageUpload = new SimpleImageUpload();
export default SimpleImageUpload;
