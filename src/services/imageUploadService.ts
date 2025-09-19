/**
 * Enhanced Image Upload Service with Robust Error Handling
 * Provides fallback mechanisms and detailed debugging for image uploads
 */

import { ref, uploadBytes, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { storage } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UploadResult {
  success: boolean;
  url?: string;
  error?: string;
  details?: any;
}

interface UploadOptions {
  maxRetries?: number;
  timeout?: number;
  enableFallback?: boolean;
  debugMode?: boolean;
}

class ImageUploadService {
  private debugMode: boolean = true;

  private debugLog(message: string, data?: any) {
    if (this.debugMode) {
      console.log(`🔧 ImageUploadService: ${message}`, data || '');
    }
  }

  /**
   * Enhanced image upload with multiple fallback strategies
   */
  async uploadImage(
    imageUri: string, 
    type: 'issue' | 'completion' | 'before' | 'after',
    options: UploadOptions = {}
  ): Promise<string> {
    const {
      maxRetries = 3,
      timeout = 30000,
      enableFallback = true,
      debugMode = true
    } = options;

    this.debugMode = debugMode;
    this.debugLog('Starting image upload', { imageUri, type, options });

    if (!imageUri) {
      throw new Error('Image URI is required');
    }

    if (!type) {
      throw new Error('Upload type is required');
    }

    // Generate unique filename
    const fileName = `${type}_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
    const storagePath = `images/${fileName}`;
    const storageRef = ref(storage, storagePath);

    this.debugLog('Generated storage path', { fileName, storagePath });

    // Try multiple upload strategies
    const strategies = [
      () => this.uploadWithFetch(imageUri, storageRef, timeout),
      () => this.uploadWithResumable(imageUri, storageRef, timeout),
      () => this.uploadWithBase64(imageUri, storageRef, timeout),
    ];

    let lastError: any = null;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      this.debugLog(`Upload attempt ${attempt}/${maxRetries}`);

      for (let strategyIndex = 0; strategyIndex < strategies.length; strategyIndex++) {
        const strategyName = ['Fetch', 'Resumable', 'Base64'][strategyIndex];
        
        try {
          this.debugLog(`Trying strategy: ${strategyName}`);
          const downloadURL = await strategies[strategyIndex]();
          
          if (downloadURL && downloadURL.startsWith('http')) {
            this.debugLog('Upload successful', { downloadURL, strategy: strategyName, attempt });
            return downloadURL;
          } else {
            throw new Error(`Invalid URL returned: ${downloadURL}`);
          }
        } catch (error) {
          lastError = error;
          this.debugLog(`Strategy ${strategyName} failed`, { error: (error as any)?.message, attempt });
          
          // If not the last strategy, continue to next strategy
          if (strategyIndex < strategies.length - 1) {
            continue;
          }
        }
      }

      // If not the last attempt, wait before retrying
      if (attempt < maxRetries) {
        const delayMs = 1000 * Math.pow(2, attempt - 1); // Exponential backoff
        this.debugLog(`Waiting ${delayMs}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, delayMs));
      }
    }

    // All strategies and retries failed
    if (enableFallback) {
      this.debugLog('All upload strategies failed, trying fallback...');
      try {
        return await this.fallbackUpload(imageUri, type);
      } catch (fallbackError) {
        this.debugLog('Fallback upload also failed', fallbackError);
      }
    }

    // Queue for later retry if possible
    await this.queueForRetry(imageUri, type, storagePath);

    const errorMessage = `Upload failed after ${maxRetries} attempts. ${(lastError as any)?.message || 'Unknown error'}`;
    this.debugLog('Upload completely failed', { errorMessage, lastError });
    throw new Error(errorMessage);
  }

  /**
   * Strategy 1: Upload using fetch and uploadBytes
   */
  private async uploadWithFetch(imageUri: string, storageRef: any, timeout: number): Promise<string> {
    this.debugLog('Using fetch upload strategy');
    
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(imageUri, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status} ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      
      this.debugLog('Image fetched successfully', { size: bytes.length });

      const contentType = this.getContentType(imageUri);
      const uploadResult = await uploadBytes(storageRef, bytes, { contentType });
      const downloadURL = await getDownloadURL(uploadResult.ref);
      
      clearTimeout(timeoutId);
      return downloadURL;
    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Strategy 2: Upload using resumable upload
   */
  private async uploadWithResumable(imageUri: string, storageRef: any, timeout: number): Promise<string> {
    this.debugLog('Using resumable upload strategy');
    
    const response = await fetch(imageUri);
    const arrayBuffer = await response.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    
    const contentType = this.getContentType(imageUri);
    const uploadTask = uploadBytesResumable(storageRef, bytes, { contentType });

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        uploadTask.cancel();
        reject(new Error('Upload timeout'));
      }, timeout);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          this.debugLog(`Upload progress: ${progress.toFixed(1)}%`);
        },
        (error) => {
          clearTimeout(timeoutId);
          reject(error);
        },
        async () => {
          clearTimeout(timeoutId);
          try {
            const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
            resolve(downloadURL);
          } catch (error) {
            reject(error);
          }
        }
      );
    });
  }

  /**
   * Strategy 3: Upload using base64 conversion
   */
  private async uploadWithBase64(imageUri: string, storageRef: any, timeout: number): Promise<string> {
    this.debugLog('Using base64 upload strategy');
    
    // Convert to base64 if not already
    let base64Data: string;
    
    if (imageUri.startsWith('data:')) {
      base64Data = imageUri;
    } else {
      const response = await fetch(imageUri);
      const blob = await response.blob();
      base64Data = await this.blobToBase64(blob);
    }

    // Convert base64 to bytes
    const base64String = base64Data.split(',')[1];
    const bytes = Uint8Array.from(atob(base64String), c => c.charCodeAt(0));
    
    const contentType = this.getContentType(imageUri);
    const uploadResult = await uploadBytes(storageRef, bytes, { contentType });
    return await getDownloadURL(uploadResult.ref);
  }

  /**
   * Fallback upload method - stores locally and returns a placeholder
   */
  private async fallbackUpload(imageUri: string, type: string): Promise<string> {
    this.debugLog('Using fallback upload method');
    
    try {
      // Store image locally for later upload
      const localKey = `fallback_image_${Date.now()}_${type}`;
      await AsyncStorage.setItem(localKey, JSON.stringify({
        uri: imageUri,
        type,
        timestamp: Date.now()
      }));

      // Return a placeholder URL that indicates fallback was used
      const fallbackUrl = `fallback://local/${localKey}`;
      this.debugLog('Image stored locally for fallback', { fallbackUrl });
      
      return fallbackUrl;
    } catch (error) {
      this.debugLog('Fallback storage failed', error);
      throw new Error('All upload methods failed including fallback');
    }
  }

  /**
   * Queue image for later retry
   */
  private async queueForRetry(imageUri: string, type: string, storagePath: string): Promise<void> {
    try {
      const queueKey = 'image_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      queue.push({
        uri: imageUri,
        type,
        storagePath,
        timestamp: Date.now(),
        retryCount: 0
      });

      await AsyncStorage.setItem(queueKey, JSON.stringify(queue));
      this.debugLog('Image queued for retry', { queueLength: queue.length });
    } catch (error) {
      this.debugLog('Failed to queue image for retry', error);
    }
  }

  /**
   * Process retry queue
   */
  async processRetryQueue(): Promise<{ processed: number; succeeded: number; failed: number }> {
    this.debugLog('Processing retry queue...');
    
    try {
      const queueKey = 'image_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      if (queue.length === 0) {
        this.debugLog('Retry queue is empty');
        return { processed: 0, succeeded: 0, failed: 0 };
      }

      let succeeded = 0;
      let failed = 0;
      const remaining = [];

      for (const item of queue) {
        try {
          this.debugLog('Retrying queued upload', item);
          const url = await this.uploadImage(item.uri, item.type, { maxRetries: 1 });
          if (url && url.startsWith('http')) {
            succeeded++;
            this.debugLog('Queued upload succeeded', { url });
          } else {
            throw new Error('Invalid URL returned');
          }
        } catch (error) {
          failed++;
          item.retryCount = (item.retryCount || 0) + 1;
          
          // Keep in queue if retry count is less than 5
          if (item.retryCount < 5) {
            remaining.push(item);
          }
          
          this.debugLog('Queued upload failed', { error: (error as any)?.message, retryCount: item.retryCount });
        }
      }

      // Update queue with remaining items
      await AsyncStorage.setItem(queueKey, JSON.stringify(remaining));
      
      const result = { processed: queue.length, succeeded, failed };
      this.debugLog('Retry queue processing completed', result);
      return result;
    } catch (error) {
      this.debugLog('Error processing retry queue', error);
      return { processed: 0, succeeded: 0, failed: 0 };
    }
  }

  /**
   * Utility methods
   */
  private getContentType(uri: string): string {
    const lower = uri.toLowerCase();
    if (lower.includes('.png') || lower.includes('png')) return 'image/png';
    if (lower.includes('.gif') || lower.includes('gif')) return 'image/gif';
    if (lower.includes('.webp') || lower.includes('webp')) return 'image/webp';
    return 'image/jpeg';
  }

  private blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  }

  /**
   * Get upload statistics
   */
  async getUploadStats(): Promise<any> {
    try {
      const queueKey = 'image_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      return {
        queuedUploads: queue.length,
        oldestQueuedUpload: queue.length > 0 ? Math.min(...queue.map((item: any) => item.timestamp)) : null,
        debugMode: this.debugMode
      };
    } catch (error) {
      return { error: (error as any)?.message };
    }
  }
}

// Export singleton instance
export const imageUploadService = new ImageUploadService();
export default ImageUploadService;
