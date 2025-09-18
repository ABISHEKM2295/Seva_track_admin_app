import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Dimensions,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Path } from 'react-native-svg';
import { PanGestureHandler, State, GestureHandlerGestureEvent, PanGestureHandlerEventPayload } from 'react-native-gesture-handler';
import { COLORS, FONTS, SPACING, BORDER_RADIUS, SHADOWS } from '../constants/theme';

const { width: screenWidth } = Dimensions.get('window');

interface DigitalSignatureProps {
  visible: boolean;
  onClose: () => void;
  onSignatureComplete: (signature: string) => void;
  title?: string;
  signerName: string;
  signerRole: string;
  department?: string;
}

const DigitalSignature: React.FC<DigitalSignatureProps> = ({
  visible,
  onClose,
  onSignatureComplete,
  title = "Digital Signature Required",
  signerName,
  signerRole,
  department,
}) => {
  const [paths, setPaths] = useState<string[]>([]);
  const [currentPath, setCurrentPath] = useState<string>('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [useTextSignature, setUseTextSignature] = useState(false);
  const [textSignature, setTextSignature] = useState('');

  const onGestureEvent = (event: any) => {
    const { x, y } = event.nativeEvent;
    
    console.log('🖋️ Gesture event:', { x, y, isDrawing });
    
    if (!isDrawing) {
      setIsDrawing(true);
      setCurrentPath(`M${x},${y}`);
      console.log('🖋️ Started drawing at:', { x, y });
    } else {
      setCurrentPath(prev => `${prev} L${x},${y}`);
    }
  };

  const onHandlerStateChange = (event: any) => {
    console.log('🖋️ Handler state change:', event.nativeEvent.state);
    
    if (event.nativeEvent.state === State.END) {
      if (currentPath) {
        setPaths(prev => [...prev, currentPath]);
        setCurrentPath('');
        console.log('🖋️ Path completed, total paths:', paths.length + 1);
      }
      setIsDrawing(false);
    }
  };

  const clearSignature = () => {
    console.log('🖋️ Clearing signature');
    setPaths([]);
    setCurrentPath('');
    setIsDrawing(false);
  };

  const saveSignature = () => {
    console.log('🖋️ Saving signature - paths:', paths.length, 'currentPath:', currentPath, 'textSignature:', textSignature);
    
    // Check if we have either drawing or text signature
    const hasDrawing = paths.length > 0 || currentPath;
    const hasTextSignature = textSignature.trim().length > 0;
    
    if (!hasDrawing && !hasTextSignature) {
      Alert.alert('❌ No Signature', 'Please provide your signature by either:\n• Drawing on the signature pad, OR\n• Using the text signature option below');
      return;
    }

    // Create signature data with metadata
    const allPaths = [...paths, currentPath].filter(path => path);
    const signatureData = {
      type: hasDrawing ? 'drawing' : 'text',
      paths: hasDrawing ? allPaths : [],
      textSignature: hasTextSignature ? textSignature.trim() : '',
      timestamp: new Date().toISOString(),
      signer: {
        name: signerName,
        role: signerRole,
        department: department || 'Government',
      },
      deviceInfo: {
        platform: 'mobile',
        userAgent: 'React Native App',
      },
    };

    console.log('🖋️ Signature data created:', { 
      type: signatureData.type, 
      pathCount: allPaths.length, 
      textLength: textSignature.length,
      signer: signatureData.signer 
    });

    // Convert to base64 or string representation
    const signatureString = JSON.stringify(signatureData);
    onSignatureComplete(signatureString);
    
    // Reset signature pad
    clearSignature();
    setTextSignature('');
  };

  const renderSignaturePad = () => (
    <View style={styles.signaturePadContainer}>
      <View style={styles.signaturePadHeader}>
        <Text style={styles.signaturePadTitle}>Sign Here</Text>
        <TouchableOpacity onPress={clearSignature} style={styles.clearButton}>
          <Ionicons name="refresh" size={20} color={COLORS.danger} />
          <Text style={styles.clearButtonText}>Clear</Text>
        </TouchableOpacity>
      </View>
      
      <View 
        style={[styles.signaturePad, isDrawing && { borderColor: COLORS.primary, borderWidth: 3 }]}
        onTouchStart={(event) => {
          const { locationX, locationY } = event.nativeEvent;
          console.log('🖋️ Touch start:', { locationX, locationY });
          setIsDrawing(true);
          setCurrentPath(`M${locationX},${locationY}`);
        }}
        onTouchMove={(event) => {
          const { locationX, locationY } = event.nativeEvent;
          console.log('🖋️ Touch move:', { locationX, locationY });
          if (isDrawing) {
            setCurrentPath(prev => `${prev} L${locationX},${locationY}`);
          }
        }}
        onTouchEnd={() => {
          console.log('🖋️ Touch end');
          if (currentPath) {
            setPaths(prev => [...prev, currentPath]);
            setCurrentPath('');
            console.log('🖋️ Path completed, total paths:', paths.length + 1);
          }
          setIsDrawing(false);
        }}
      >
        <Svg height="100%" width="100%" style={StyleSheet.absoluteFillObject}>
          {paths.map((path, index) => (
            <Path
              key={index}
              d={path}
              stroke={COLORS.primary}
              strokeWidth="3"
              fill="transparent"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
          {currentPath && (
            <Path
              d={currentPath}
              stroke={COLORS.primary}
              strokeWidth="3"
              fill="transparent"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </Svg>
        
        {paths.length === 0 && !currentPath && !isDrawing && (
          <View style={styles.signaturePlaceholder}>
            <Ionicons name="create-outline" size={48} color={COLORS.text.light} />
            <Text style={styles.placeholderText}>
              Touch and drag to draw your signature
            </Text>
          </View>
        )}
        
        {isDrawing && (
          <View style={[styles.signaturePlaceholder, { backgroundColor: 'rgba(255,153,51,0.1)' }]}>
            <Text style={[styles.placeholderText, { color: COLORS.primary }]}>
              ✍️ Drawing signature...
            </Text>
          </View>
        )}
      </View>
      
      {/* Alternative Text Signature */}
      <View style={styles.textSignatureContainer}>
        <Text style={styles.textSignatureTitle}>
          Can't draw? Use text signature instead:
        </Text>
        <TextInput
          style={styles.textSignatureInput}
          placeholder={`Type your full name: ${signerName}`}
          value={textSignature}
          onChangeText={setTextSignature}
          multiline={false}
          maxLength={100}
        />
        <Text style={styles.textSignatureHint}>
          This will be used as your digital signature
        </Text>
      </View>
    </View>
  );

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
              <Ionicons name="document-text" size={24} color={COLORS.primary} />
              <Text style={styles.title}>{title}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={COLORS.text.secondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.signerInfo}>
            <View style={styles.signerCard}>
              <View style={styles.signerHeader}>
                <View style={styles.signerIcon}>
                  <Ionicons name="person" size={24} color={COLORS.text.white} />
                </View>
                <View style={styles.signerDetails}>
                  <Text style={styles.signerName}>{signerName}</Text>
                  <Text style={styles.signerRole}>{signerRole}</Text>
                  {department && (
                    <Text style={styles.signerDepartment}>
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

          {renderSignaturePad()}

          <View style={styles.actions}>
            <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={saveSignature} style={styles.saveButton}>
              <Ionicons name="checkmark-circle" size={20} color={COLORS.text.white} />
              <Text style={styles.saveButtonText}>Sign & Submit</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.disclaimer}>
            <Ionicons name="shield-checkmark" size={16} color={COLORS.success} />
            <Text style={styles.disclaimerText}>
              This digital signature is legally binding and will be stored securely with timestamp and device information.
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
    width: screenWidth - 40,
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
  signerInfo: {
    padding: SPACING.lg,
  },
  signerCard: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary,
  },
  signerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  signerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  signerDetails: {
    flex: 1,
  },
  signerName: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text.primary,
  },
  signerRole: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  signerDepartment: {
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
  signaturePadContainer: {
    margin: SPACING.lg,
  },
  signaturePadHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  signaturePadTitle: {
    fontSize: FONTS.sizes.md,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.text.primary,
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    borderRadius: BORDER_RADIUS.sm,
    backgroundColor: COLORS.danger + '20',
  },
  clearButtonText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.danger,
    marginLeft: 4,
    fontWeight: FONTS.weights.medium,
  },
  signaturePad: {
    height: 200,
    backgroundColor: '#FAFAFA',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.text.light,
    borderStyle: 'dashed',
    position: 'relative',
  },
  signaturePlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  placeholderText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.light,
    marginTop: SPACING.xs,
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
  saveButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.success,
    marginLeft: SPACING.sm,
  },
  saveButtonText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.text.white,
    fontWeight: FONTS.weights.bold,
    marginLeft: SPACING.xs,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: SPACING.lg,
    backgroundColor: COLORS.success + '10',
    borderBottomLeftRadius: BORDER_RADIUS.lg,
    borderBottomRightRadius: BORDER_RADIUS.lg,
  },
  disclaimerText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.secondary,
    lineHeight: 18,
    flex: 1,
  },
  textSignatureContainer: {
    padding: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.text.light,
    backgroundColor: '#F8F9FA',
  },
  textSignatureTitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text.secondary,
    marginBottom: SPACING.sm,
    fontWeight: FONTS.weights.medium,
  },
  textSignatureInput: {
    borderWidth: 1,
    borderColor: COLORS.text.light,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    fontSize: FONTS.sizes.md,
    backgroundColor: COLORS.text.white,
    marginBottom: SPACING.xs,
  },
  textSignatureHint: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.text.light,
    fontStyle: 'italic',
  },
});

export default DigitalSignature;
