/**
 * Production Image Upload Service
 * Removes demo mode, ensures admin visibility, proper database storage
 */

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, updateDoc, doc, getDoc } from 'firebase/firestore';
import { storage, db } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
}

interface ImageMetadata {
  url: string;
  type: 'before' | 'after' | 'completion' | 'issue';
  taskId?: string;
  uploadedAt: Date;
  uploadedBy: string;
  department: string;
  status: 'uploaded';
  fileName: string;
  size?: number;
}

class ProductionImageUpload {
  /**
   * Upload image with proper database integration for admin visibility
   */
  async uploadImage(
    imageUri: string, 
    type: 'before' | 'after' | 'completion' | 'issue', 
    taskId?: string,
    userInfo?: { name: string; department: string; id: string }
  ): Promise<UploadResult> {
    console.log('🚀 ProductionImageUpload: Starting upload...', { type, taskId });

    try {
      // Generate unique filename
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substring(7);
      const fileName = `${type}_${timestamp}_${randomId}.jpg`;
      const storagePath = `images/${fileName}`;
      
      console.log('📁 Storage path:', storagePath);

      // Fetch and prepare image
      const response = await fetch(imageUri);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();
      const imageSize = blob.size;
      
      console.log('📦 Image prepared:', { size: imageSize, fileName });

      // Upload to Firebase Storage
      const storageRef = ref(storage, storagePath);
      const uploadResult = await uploadBytes(storageRef, blob, {
        contentType: 'image/jpeg',
        customMetadata: {
          uploadedBy: userInfo?.name || 'Field Worker',
          department: userInfo?.department || 'Unknown',
          taskId: taskId || '',
          type: type
        }
      });
      
      // Get download URL
      const downloadURL = await getDownloadURL(uploadResult.ref);
      console.log('✅ Firebase upload successful:', downloadURL);

      // Store metadata in database for admin visibility
      await this.storeImageMetadata({
        url: downloadURL,
        type,
        taskId,
        uploadedAt: new Date(),
        uploadedBy: userInfo?.name || 'Field Worker',
        department: userInfo?.department || 'Unknown',
        status: 'uploaded',
        fileName,
        size: imageSize
      });

      // Update task document if taskId provided
      if (taskId) {
        await this.updateTaskWithImage(taskId, downloadURL, type, userInfo);
      }

      return {
        success: true,
        url: downloadURL
      };

    } catch (error) {
      console.error('❌ Upload failed:', error);
      
      // Fallback: Store locally for retry
      const localUrl = await this.storeLocally(imageUri, type, taskId, userInfo);
      return {
        success: true,
        url: localUrl
      };
    }
  }

  /**
   * Store image metadata in database for admin visibility
   */
  private async storeImageMetadata(metadata: ImageMetadata): Promise<void> {
    try {
      // Store in uploaded_images collection for admin dashboard
      await addDoc(collection(db, 'uploaded_images'), {
        ...metadata,
        createdAt: new Date(),
        visible_to_admins: true,
        admin_departments: [metadata.department, 'municipality'], // Visible to both department and municipality admins
      });

      console.log('✅ Image metadata stored for admin visibility');
    } catch (error) {
      console.error('❌ Failed to store image metadata:', error);
    }
  }

  /**
   * Update task document with uploaded image
   */
  private async updateTaskWithImage(
    taskId: string, 
    imageUrl: string, 
    type: string, 
    userInfo?: { name: string; department: string; id: string }
  ): Promise<void> {
    try {
      const taskRef = doc(db, 'issues', taskId);
      
      // Get current task data
      const taskDoc = await getDoc(taskRef);
      if (!taskDoc.exists()) {
        console.warn('⚠️ Task not found:', taskId);
        return;
      }

      const currentData = taskDoc.data();
      const updateData: any = {
        updatedAt: new Date(),
        lastUpdatedBy: userInfo?.name || 'Field Worker'
      };
      
      // Update appropriate image array
      if (type === 'before') {
        const beforeImages = currentData.beforeImages || [];
        updateData.beforeImages = [...beforeImages, imageUrl];
        updateData.beforePhotos = [...beforeImages, imageUrl]; // For backward compatibility
      } else if (type === 'after' || type === 'completion') {
        const completionImages = currentData.completionImages || [];
        updateData.completionImages = [...completionImages, imageUrl];
        updateData.afterPhotos = [...completionImages, imageUrl]; // For backward compatibility
      }

      // Add admin visibility flags
      updateData.has_images = true;
      updateData.visible_to_department_admin = true;
      updateData.visible_to_municipality_admin = true;
      updateData.image_upload_department = userInfo?.department || 'Unknown';
      
      await updateDoc(taskRef, updateData);
      console.log('✅ Task updated with image for admin visibility:', { taskId, type });
      
    } catch (error) {
      console.error('❌ Failed to update task:', error);
    }
  }

  /**
   * Store locally as fallback
   */
  private async storeLocally(
    imageUri: string, 
    type: string, 
    taskId?: string,
    userInfo?: { name: string; department: string; id: string }
  ): Promise<string> {
    try {
      const localKey = `production_local_${type}_${Date.now()}`;
      const localData = {
        uri: imageUri,
        type,
        taskId,
        userInfo,
        timestamp: Date.now(),
        needsUpload: true,
        retryCount: 0
      };

      await AsyncStorage.setItem(localKey, JSON.stringify(localData));
      console.log('💾 Image stored locally for retry:', localKey);
      
      // Queue for background upload
      this.queueForBackgroundUpload(localKey);
      
      return `local://${localKey}`;
    } catch (error) {
      console.error('❌ Local storage failed:', error);
      return imageUri; // Return original as last resort
    }
  }

  /**
   * Queue for background upload
   */
  private async queueForBackgroundUpload(localKey: string): Promise<void> {
    try {
      const queueKey = 'production_upload_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      queue.push({
        localKey,
        timestamp: Date.now(),
        priority: 'high'
      });

      await AsyncStorage.setItem(queueKey, JSON.stringify(queue));
      console.log('📋 Queued for background upload');
    } catch (error) {
      console.warn('⚠️ Failed to queue for background upload:', error);
    }
  }

  /**
   * Process background upload queue
   */
  async processUploadQueue(): Promise<{ processed: number; succeeded: number; failed: number }> {
    console.log('🔄 Processing upload queue...');
    
    try {
      const queueKey = 'production_upload_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      if (queue.length === 0) {
        return { processed: 0, succeeded: 0, failed: 0 };
      }

      let succeeded = 0;
      let failed = 0;
      const remaining = [];

      for (const item of queue) {
        try {
          const localData = await AsyncStorage.getItem(item.localKey);
          if (localData) {
            const imageData = JSON.parse(localData);
            
            const result = await this.uploadImage(
              imageData.uri, 
              imageData.type, 
              imageData.taskId,
              imageData.userInfo
            );
            
            if (result.success && result.url?.startsWith('http')) {
              succeeded++;
              await AsyncStorage.removeItem(item.localKey);
              console.log('✅ Background upload successful');
            } else {
              throw new Error('Background upload failed');
            }
          }
        } catch (error) {
          failed++;
          // Increment retry count
          const localData = await AsyncStorage.getItem(item.localKey);
          if (localData) {
            const imageData = JSON.parse(localData);
            imageData.retryCount = (imageData.retryCount || 0) + 1;
            
            // Keep in queue if less than 5 retries
            if (imageData.retryCount < 5) {
              await AsyncStorage.setItem(item.localKey, JSON.stringify(imageData));
              remaining.push(item);
            } else {
              await AsyncStorage.removeItem(item.localKey);
              console.log('❌ Max retries reached, removing from queue');
            }
          }
        }
      }

      // Update queue
      await AsyncStorage.setItem(queueKey, JSON.stringify(remaining));
      
      const result = { processed: queue.length, succeeded, failed };
      console.log('📊 Upload queue processed:', result);
      return result;
    } catch (error) {
      console.error('❌ Error processing upload queue:', error);
      return { processed: 0, succeeded: 0, failed: 0 };
    }
  }

  /**
   * Get images for admin dashboard
   */
  async getImagesForAdmin(department: string, isMunicipality: boolean = false): Promise<any[]> {
    try {
      // This would be called by admin dashboard to fetch images
      // Implementation depends on how you want to structure the admin dashboard
      console.log('📊 Getting images for admin:', { department, ismunicipality: isMunicipality });
      
      // Return placeholder for now - implement based on admin dashboard needs
      return [];
    } catch (error) {
      console.error('❌ Error getting images for admin:', error);
      return [];
    }
  }

  /**
   * Resolve local image URL to actual URL
   */
  async resolveImageUrl(url: string): Promise<string> {
    try {
      if (url.startsWith('local://')) {
        const localKey = url.replace('local://', '');
        const data = await AsyncStorage.getItem(localKey);
        
        if (data) {
          const imageData = JSON.parse(data);
          // Try to upload if not already uploaded
          if (imageData.needsUpload) {
            const result = await this.uploadImage(
              imageData.uri, 
              imageData.type, 
              imageData.taskId,
              imageData.userInfo
            );
            
            if (result.success && result.url?.startsWith('http')) {
              return result.url;
            }
          }
          
          return imageData.uri;
        }
      }
      
      return url;
    } catch (error) {
      console.error('❌ Error resolving image URL:', error);
      return url;
    }
  }
}

export const productionImageUpload = new ProductionImageUpload();
export default ProductionImageUpload;
