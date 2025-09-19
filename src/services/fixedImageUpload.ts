/**
 * FIXED IMAGE UPLOAD SERVICE
 * Resolves the authentication issue causing Firebase Storage uploads to fail
 */

import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import { storage, auth } from '../config/firebase';
import AsyncStorage from '@react-native-async-storage/async-storage';

class FixedImageUpload {
  private isAuthenticating = false;
  private authPromise: Promise<void> | null = null;

  /**
   * Ensure user is authenticated with Firebase Auth
   */
  private async ensureAuthenticated(): Promise<void> {
    return new Promise((resolve, reject) => {
      // If already authenticating, wait for that process
      if (this.authPromise) {
        return this.authPromise.then(resolve).catch(reject);
      }

      // Check if already authenticated
      if (auth.currentUser) {
        console.log('✅ User already authenticated:', auth.currentUser.uid);
        resolve();
        return;
      }

      // Start authentication process
      this.isAuthenticating = true;
      this.authPromise = new Promise<void>((authResolve, authReject) => {
        console.log('🔐 Authenticating with Firebase Auth...');
        
        // Listen for auth state changes
        const unsubscribe = onAuthStateChanged(auth, (user) => {
          if (user) {
            console.log('✅ Firebase Auth successful:', user.uid);
            unsubscribe();
            this.isAuthenticating = false;
            this.authPromise = null;
            authResolve();
          }
        });

        // Sign in anonymously
        signInAnonymously(auth)
          .then(() => {
            console.log('🔐 Anonymous sign-in initiated...');
          })
          .catch((error) => {
            console.error('❌ Firebase Auth failed:', error);
            unsubscribe();
            this.isAuthenticating = false;
            this.authPromise = null;
            authReject(error);
          });

        // Timeout after 10 seconds
        setTimeout(() => {
          if (this.isAuthenticating) {
            console.error('❌ Firebase Auth timeout');
            unsubscribe();
            this.isAuthenticating = false;
            this.authPromise = null;
            authReject(new Error('Authentication timeout'));
          }
        }, 10000);
      });

      this.authPromise.then(resolve).catch(reject);
    });
  }

  /**
   * Upload image with proper authentication
   */
  async uploadImage(imageUri: string, type: 'before' | 'after' | 'completion' | 'issue'): Promise<string> {
    console.log('🚀 FixedImageUpload: Starting upload...', { imageUri: imageUri.substring(0, 50), type });

    try {
      // Step 1: Ensure Firebase Authentication
      await this.ensureAuthenticated();
      console.log('✅ Authentication confirmed');

      // Step 2: Prepare image data
      const response = await fetch(imageUri);
      if (!response.ok) {
        throw new Error(`Failed to fetch image: ${response.status}`);
      }

      const blob = await response.blob();
      console.log('📦 Image blob prepared:', { size: blob.size, type: blob.type });

      // Step 3: Create storage reference
      const fileName = `${type}_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
      const storagePath = `images/${fileName}`;
      const storageRef = ref(storage, storagePath);
      console.log('📁 Storage reference created:', storagePath);

      // Step 4: Upload to Firebase Storage
      console.log('⬆️ Starting Firebase Storage upload...');
      const uploadResult = await uploadBytes(storageRef, blob, {
        contentType: blob.type || 'image/jpeg'
      });
      console.log('✅ Upload completed');

      // Step 5: Get download URL
      console.log('🔗 Getting download URL...');
      const downloadURL = await getDownloadURL(uploadResult.ref);
      console.log('✅ Download URL obtained:', downloadURL);

      // Step 6: Store success info locally
      await this.storeUploadSuccess(imageUri, downloadURL, type);

      return downloadURL;
    } catch (error) {
      console.error('❌ FixedImageUpload error:', error);
      
      // Fallback: Store locally
      const fallbackUrl = await this.storeLocalFallback(imageUri, type);
      console.log('💾 Stored as local fallback:', fallbackUrl);
      
      return fallbackUrl;
    }
  }

  /**
   * Store successful upload info
   */
  private async storeUploadSuccess(originalUri: string, firebaseUrl: string, type: string): Promise<void> {
    try {
      const successKey = `upload_success_${Date.now()}`;
      await AsyncStorage.setItem(successKey, JSON.stringify({
        originalUri,
        firebaseUrl,
        type,
        timestamp: Date.now(),
        status: 'uploaded'
      }));
      console.log('📝 Upload success recorded');
    } catch (error) {
      console.warn('⚠️ Failed to record upload success:', error);
    }
  }

  /**
   * Store image locally as fallback
   */
  private async storeLocalFallback(imageUri: string, type: string): Promise<string> {
    try {
      const fallbackKey = `local_fallback_${Date.now()}_${type}`;
      await AsyncStorage.setItem(fallbackKey, JSON.stringify({
        uri: imageUri,
        type,
        timestamp: Date.now(),
        status: 'local_fallback',
        needsUpload: true
      }));

      // Queue for retry
      await this.queueForRetry(imageUri, type, fallbackKey);

      return `local://${fallbackKey}`;
    } catch (error) {
      console.error('❌ Local fallback failed:', error);
      // Return original URI as last resort
      return imageUri;
    }
  }

  /**
   * Queue failed upload for retry
   */
  private async queueForRetry(imageUri: string, type: string, fallbackKey: string): Promise<void> {
    try {
      const queueKey = 'fixed_upload_retry_queue';
      const existing = await AsyncStorage.getItem(queueKey);
      const queue = existing ? JSON.parse(existing) : [];
      
      queue.push({
        uri: imageUri,
        type,
        fallbackKey,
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
      const queueKey = 'fixed_upload_retry_queue';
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
          console.log('🔄 Retrying upload:', item.fallbackKey);
          const firebaseUrl = await this.uploadImage(item.uri, item.type);
          
          if (firebaseUrl && firebaseUrl.startsWith('http')) {
            succeeded++;
            console.log('✅ Retry successful');
            
            // Update local storage with Firebase URL
            await AsyncStorage.setItem(item.fallbackKey, JSON.stringify({
              uri: item.uri,
              type: item.type,
              firebaseUrl,
              timestamp: Date.now(),
              status: 'uploaded_on_retry'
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
   * Check authentication status
   */
  async checkAuthStatus(): Promise<{ authenticated: boolean; uid?: string }> {
    try {
      if (auth.currentUser) {
        return { authenticated: true, uid: auth.currentUser.uid };
      } else {
        return { authenticated: false };
      }
    } catch (error) {
      console.error('❌ Error checking auth status:', error);
      return { authenticated: false };
    }
  }

  /**
   * Force re-authentication
   */
  async forceReauth(): Promise<void> {
    try {
      console.log('🔄 Forcing re-authentication...');
      this.authPromise = null;
      this.isAuthenticating = false;
      
      if (auth.currentUser) {
        await auth.signOut();
      }
      
      await this.ensureAuthenticated();
      console.log('✅ Re-authentication completed');
    } catch (error) {
      console.error('❌ Re-authentication failed:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const fixedImageUpload = new FixedImageUpload();
export default FixedImageUpload;
