/**
 * Image Upload Testing Suite for Field Worker Screens
 * Tests PhotoUpload component and Firebase Storage integration
 */

import firebaseService from './firebaseService';
import * as ImagePicker from 'expo-image-picker';

interface ImageUploadTestResult {
  testName: string;
  success: boolean;
  message: string;
  details?: any;
}

class ImageUploadTestSuite {
  private results: ImageUploadTestResult[] = [];

  /**
   * Test camera permissions
   */
  async testCameraPermissions(): Promise<ImageUploadTestResult> {
    try {
      console.log('🧪 Testing camera permissions...');
      
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      
      if (status === 'granted') {
        return {
          testName: 'Camera Permissions',
          success: true,
          message: '✅ Camera permissions granted successfully',
          details: { status }
        };
      } else {
        return {
          testName: 'Camera Permissions',
          success: false,
          message: '❌ Camera permissions not granted',
          details: { status }
        };
      }
    } catch (error) {
      return {
        testName: 'Camera Permissions',
        success: false,
        message: `❌ Error requesting camera permissions: ${(error as any)?.message}`,
        details: { error }
      };
    }
  }

  /**
   * Test media library permissions
   */
  async testMediaLibraryPermissions(): Promise<ImageUploadTestResult> {
    try {
      console.log('🧪 Testing media library permissions...');
      
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (status === 'granted') {
        return {
          testName: 'Media Library Permissions',
          success: true,
          message: '✅ Media library permissions granted successfully',
          details: { status }
        };
      } else {
        return {
          testName: 'Media Library Permissions',
          success: false,
          message: '❌ Media library permissions not granted',
          details: { status }
        };
      }
    } catch (error) {
      return {
        testName: 'Media Library Permissions',
        success: false,
        message: `❌ Error requesting media library permissions: ${(error as any)?.message}`,
        details: { error }
      };
    }
  }

  /**
   * Test Firebase Storage upload with mock image URI
   */
  async testFirebaseStorageUpload(): Promise<ImageUploadTestResult> {
    try {
      console.log('🧪 Testing Firebase Storage upload...');
      
      // Create a simple test image data URI
      const testImageUri = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
      
      const uploadedUrl = await firebaseService.uploadImage(testImageUri, 'completion');
      
      if (uploadedUrl && uploadedUrl.startsWith('http')) {
        return {
          testName: 'Firebase Storage Upload',
          success: true,
          message: '✅ Firebase Storage upload successful',
          details: { uploadedUrl }
        };
      } else {
        return {
          testName: 'Firebase Storage Upload',
          success: false,
          message: '❌ Firebase Storage upload failed - invalid URL returned',
          details: { uploadedUrl }
        };
      }
    } catch (error) {
      return {
        testName: 'Firebase Storage Upload',
        success: false,
        message: `❌ Firebase Storage upload error: ${(error as any)?.message}`,
        details: { error }
      };
    }
  }

  /**
   * Test ImagePicker configuration
   */
  async testImagePickerConfig(): Promise<ImageUploadTestResult> {
    try {
      console.log('🧪 Testing ImagePicker configuration...');
      
      // Check if ImagePicker is properly configured
      const hasMediaTypes = ImagePicker.MediaTypeOptions && ImagePicker.MediaTypeOptions.Images;
      const hasLaunchCamera = typeof ImagePicker.launchCameraAsync === 'function';
      const hasLaunchLibrary = typeof ImagePicker.launchImageLibraryAsync === 'function';
      
      if (hasMediaTypes && hasLaunchCamera && hasLaunchLibrary) {
        return {
          testName: 'ImagePicker Configuration',
          success: true,
          message: '✅ ImagePicker is properly configured',
          details: { hasMediaTypes, hasLaunchCamera, hasLaunchLibrary }
        };
      } else {
        return {
          testName: 'ImagePicker Configuration',
          success: false,
          message: '❌ ImagePicker configuration incomplete',
          details: { hasMediaTypes, hasLaunchCamera, hasLaunchLibrary }
        };
      }
    } catch (error) {
      return {
        testName: 'ImagePicker Configuration',
        success: false,
        message: `❌ Error testing ImagePicker configuration: ${(error as any)?.message}`,
        details: { error }
      };
    }
  }

  /**
   * Run all image upload tests
   */
  async runAllTests(): Promise<ImageUploadTestResult[]> {
    console.log('🚀 Starting Image Upload Test Suite...');
    
    this.results = [];
    
    // Run all tests
    this.results.push(await this.testImagePickerConfig());
    this.results.push(await this.testCameraPermissions());
    this.results.push(await this.testMediaLibraryPermissions());
    this.results.push(await this.testFirebaseStorageUpload());
    
    // Print summary
    this.printTestSummary();
    
    return this.results;
  }

  /**
   * Print test results summary
   */
  private printTestSummary(): void {
    console.log('\n📊 IMAGE UPLOAD TEST RESULTS SUMMARY');
    console.log('=====================================');
    
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    this.results.forEach(result => {
      console.log(`${result.success ? '✅' : '❌'} ${result.testName}: ${result.message}`);
    });
    
    console.log('\n📈 SUMMARY:');
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests}`);
    console.log(`Failed: ${failedTests}`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
    
    if (failedTests === 0) {
      console.log('\n🎉 ALL TESTS PASSED! Image upload functionality is working correctly.');
    } else {
      console.log('\n⚠️ Some tests failed. Please check the issues above.');
    }
  }

  /**
   * Quick diagnostic for field worker image upload issues
   */
  async quickDiagnostic(): Promise<void> {
    console.log('🔍 QUICK IMAGE UPLOAD DIAGNOSTIC');
    console.log('=================================');
    
    try {
      // Check permissions
      const cameraPermission = await ImagePicker.getCameraPermissionsAsync();
      const mediaPermission = await ImagePicker.getMediaLibraryPermissionsAsync();
      
      console.log(`📸 Camera Permission: ${cameraPermission.status}`);
      console.log(`📱 Media Library Permission: ${mediaPermission.status}`);
      
      // Check ImagePicker availability
      console.log(`🖼️ ImagePicker.launchCameraAsync available: ${typeof ImagePicker.launchCameraAsync === 'function'}`);
      console.log(`📚 ImagePicker.launchImageLibraryAsync available: ${typeof ImagePicker.launchImageLibraryAsync === 'function'}`);
      console.log(`🎯 ImagePicker.MediaTypeOptions.Images available: ${!!ImagePicker.MediaTypeOptions?.Images}`);
      
      // Check Firebase configuration
      console.log(`🔥 Firebase uploadImage method available: ${typeof firebaseService.uploadImage === 'function'}`);
      
      console.log('\n💡 RECOMMENDATIONS:');
      if (cameraPermission.status !== 'granted') {
        console.log('- Request camera permissions in your app');
      }
      if (mediaPermission.status !== 'granted') {
        console.log('- Request media library permissions in your app');
      }
      console.log('- Ensure you have a stable internet connection for Firebase uploads');
      console.log('- Check Firebase Storage rules allow authenticated uploads');
      
    } catch (error) {
      console.error('❌ Error in diagnostic:', error);
    }
  }
}

// Export singleton instance
export const imageUploadTestSuite = new ImageUploadTestSuite();

// Export class for custom instances
export default ImageUploadTestSuite;

/**
 * Usage Examples:
 * 
 * // Run all tests
 * import { imageUploadTestSuite } from './imageUploadTest';
 * const results = await imageUploadTestSuite.runAllTests();
 * 
 * // Quick diagnostic
 * await imageUploadTestSuite.quickDiagnostic();
 * 
 * // Individual tests
 * const cameraTest = await imageUploadTestSuite.testCameraPermissions();
 * const uploadTest = await imageUploadTestSuite.testFirebaseStorageUpload();
 */
