import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';

interface FingerprintCaptureProps {
  visible: boolean;
  onClose: () => void;
  onFingerprintCaptured: (fingerprintData: string) => void;
  title?: string;
  workerName: string;
  department?: string;
}

const FingerprintCapture: React.FC<FingerprintCaptureProps> = ({
  visible,
  onClose,
  onFingerprintCaptured,
  title = "Fingerprint Authentication Required",
  workerName,
  department,
}) => {
  const [isCapturing, setIsCapturing] = useState(false);
  const [biometricType, setBiometricType] = useState<string>('');

  React.useEffect(() => {
    checkBiometricAvailability();
  }, []);

  const checkBiometricAvailability = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      
      console.log('🔐 Biometric availability:', { hasHardware, isEnrolled, supportedTypes });
      
      if (!hasHardware) {
        setBiometricType('none');
        return;
      }
      
      if (!isEnrolled) {
        setBiometricType('not_enrolled');
        return;
      }
      
      if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        setBiometricType('fingerprint');
      } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setBiometricType('face');
      } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
        setBiometricType('iris');
      } else {
        setBiometricType('unknown');
      }
    } catch (error) {
      console.error('❌ Error checking biometric availability:', error);
      setBiometricType('error');
    }
  };

  const captureFingerprint = async () => {
    if (biometricType === 'none' || biometricType === 'not_enrolled') {
      Alert.alert(
        'Biometric Not Available',
        'Your device does not support biometric authentication or no biometric data is enrolled. Please use the alternative authentication method.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Use Alternative', onPress: useAlternativeAuth }
        ]
      );
      return;
    }

    setIsCapturing(true);
    try {
      console.log('🔐 Starting biometric authentication...');
      
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Verify your identity for ${workerName}`,
        subPromptMessage: 'Use your fingerprint to complete task submission',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Passcode',
        disableDeviceFallback: false,
      });

      console.log('🔐 Biometric authentication result:', result);

      if (result.success) {
        // Create fingerprint data with metadata
        const fingerprintData = {
          type: 'biometric_authentication',
          biometricType: biometricType,
          timestamp: new Date().toISOString(),
          worker: {
            name: workerName,
            department: department || 'Government',
          },
          deviceInfo: {
            platform: Platform.OS,
            hasHardware: true,
            isEnrolled: true,
          },
          authenticationResult: {
            success: result.success,
            error: result.error,
          },
        };

        console.log('✅ Biometric authentication successful');
        onFingerprintCaptured(JSON.stringify(fingerprintData));
      } else {
        console.log('❌ Biometric authentication failed:', result.error);
        Alert.alert(
          'Authentication Failed',
          'Biometric authentication was not successful. Please try again or use the alternative method.',
          [
            { text: 'Try Again', onPress: captureFingerprint },
            { text: 'Use Alternative', onPress: useAlternativeAuth }
          ]
        );
      }
    } catch (error) {
      console.error('❌ Biometric authentication error:', error);
      Alert.alert(
        'Authentication Error',
        'An error occurred during biometric authentication. Please try again or use the alternative method.',
        [
          { text: 'Try Again', onPress: captureFingerprint },
          { text: 'Use Alternative', onPress: useAlternativeAuth }
        ]
      );
    } finally {
      setIsCapturing(false);
    }
  };

  const useAlternativeAuth = () => {
    Alert.alert(
      'Alternative Authentication',
      'Please provide your employee ID and confirm your identity manually.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Confirm Identity', 
          onPress: () => {
            // Create alternative authentication data
            const alternativeData = {
              type: 'alternative_authentication',
              method: 'manual_verification',
              timestamp: new Date().toISOString(),
              worker: {
                name: workerName,
                department: department || 'Government',
              },
              deviceInfo: {
                platform: Platform.OS,
                biometricAvailable: biometricType !== 'none',
              },
              note: 'Manual identity verification used due to biometric unavailability',
            };

            onFingerprintCaptured(JSON.stringify(alternativeData));
          }
        }
      ]
    );
  };

  const getBiometricIcon = () => {
    switch (biometricType) {
      case 'fingerprint': return 'finger-print';
      case 'face': return 'scan';
      case 'iris': return 'eye';
      default: return 'shield-checkmark';
    }
  };

  const getBiometricText = () => {
    switch (biometricType) {
      case 'fingerprint': return 'Fingerprint';
      case 'face': return 'Face Recognition';
      case 'iris': return 'Iris Scan';
      case 'none': return 'Not Available';
      case 'not_enrolled': return 'Not Set Up';
      default: return 'Biometric';
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <View style={styles.headerContent}>
              <Ionicons name="shield-checkmark" size={24} color={COLORS.primary} />
              <Text style={styles.title}>{title}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text.secondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.workerInfo}>
            <View style={styles.workerCard}>
              <View style={styles.workerHeader}>
                <View style={styles.workerIcon}>
                  <Ionicons name="person" size={24} color={COLORS.text.white} />
                </View>
                <View style={styles.workerDetails}>
                  <Text style={styles.workerName}>{workerName}</Text>
                  <Text style={styles.workerRole}>Government Field Worker</Text>
                  {department && (
                    <Text style={styles.workerDepartment}>
                      🇮🇳 {department.charAt(0).toUpperCase() + department.slice(1)} Department
                    </Text>
                  )}
                </View>
              </View>
              
              <View style={styles.timestampContainer}>
                <Ionicons name="time" size={16} color={COLORS.text.secondary} />
                <Text style={styles.timestamp}>
                  {new Date().toLocaleString('en-IN')}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.biometricSection}>
            <View style={styles.biometricIconContainer}>
              <Ionicons 
                name={getBiometricIcon() as any} 
                size={64} 
                color={biometricType === 'none' || biometricType === 'not_enrolled' ? COLORS.text.light : COLORS.primary} 
              />
            </View>
            
            <Text style={styles.biometricTitle}>
              {getBiometricText()} Authentication
            </Text>
            
            <Text style={styles.biometricDescription}>
              {biometricType === 'none' || biometricType === 'not_enrolled' 
                ? 'Biometric authentication is not available on this device. Please use the alternative method below.'
                : `Use your ${getBiometricText().toLowerCase()} to verify your identity and complete the task submission.`
              }
            </Text>
          </View>

          <View style={styles.actions}>
            <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              onPress={captureFingerprint} 
              style={[styles.authenticateButton, isCapturing && styles.authenticateButtonDisabled]}
              disabled={isCapturing}
            >
              {isCapturing ? (
                <ActivityIndicator size="small" color={COLORS.text.white} />
              ) : (
                <>
                  <Ionicons name={getBiometricIcon() as any} size={20} color={COLORS.text.white} />
                  <Text style={styles.authenticateButtonText}>
                    {biometricType === 'none' || biometricType === 'not_enrolled' 
                      ? 'Use Alternative' 
                      : `Authenticate with ${getBiometricText()}`
                    }
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.disclaimer}>
            <Ionicons name="information-circle" size={16} color={COLORS.info} />
            <Text style={styles.disclaimerText}>
              This authentication is required for task completion verification and will be stored securely with timestamp and device information.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    width: '90%',
    maxHeight: '90%',
    ...SHADOWS.large,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.text.light,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginLeft: SPACING.sm,
  },
  closeButton: {
    padding: SPACING.xs,
  },
  workerInfo: {
    padding: SPACING.lg,
  },
  workerCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  workerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  workerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  workerDetails: {
    flex: 1,
  },
  workerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  workerRole: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  workerDepartment: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.primary,
    marginTop: 2,
    fontWeight: FONTS.weights.medium,
  },
  timestampContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timestamp: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    marginLeft: 4,
  },
  biometricSection: {
    alignItems: 'center',
    padding: SPACING.lg,
  },
  biometricIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.text.light,
    borderStyle: 'dashed',
  },
  biometricTitle: {
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
    marginBottom: SPACING.sm,
  },
  biometricDescription: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  actions: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
    marginRight: SPACING.sm,
    backgroundColor: COLORS.text.light,
  },
  cancelButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.secondary,
    fontWeight: FONTS.weights.medium,
  },
  authenticateButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.success,
    marginLeft: SPACING.sm,
  },
  authenticateButtonDisabled: {
    backgroundColor: COLORS.text.light,
  },
  authenticateButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.bold,
    marginLeft: SPACING.xs,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    backgroundColor: COLORS.info + '10',
    borderBottomLeftRadius: BORDER_RADIUS.lg,
    borderBottomRightRadius: BORDER_RADIUS.lg,
  },
  disclaimerText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
    flex: 1,
  },
});

export default FingerprintCapture;
