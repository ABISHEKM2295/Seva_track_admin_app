import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import { COLORS, SHADOWS } from '../constants/theme';

interface GradientBackgroundProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'patriotic' | 'government' | 'professional';
}

const GradientBackground: React.FC<GradientBackgroundProps> = ({ 
  children, 
  variant = 'professional' 
}) => {
  const getGradientColors = () => {
    switch (variant) {
      case 'primary':
        return COLORS.gradients.primary; // Professional Saffron gradient
      case 'secondary':
        return COLORS.gradients.secondary; // Professional Navy gradient
      case 'patriotic':
        return COLORS.gradients.patriotic; // Professional Tricolor gradient
      case 'government':
        return COLORS.gradients.government; // Professional dark gradient
      case 'professional':
      default:
        return [COLORS.background, COLORS.surface, '#FAFBFC']; // Professional clean look
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={getGradientColors()}
        style={styles.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
      >
        {/* Professional Government Header Accent */}
        <View style={styles.headerAccent} />
        
        {/* Patriotic Corner Accent */}
        <View style={styles.cornerAccent}>
          <View style={styles.saffronStripe} />
          <View style={styles.greenStripe} />
        </View>
        
        {children}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  headerAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: COLORS.patriotic.saffron,
    ...SHADOWS.small,
  },
  cornerAccent: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 60,
    height: 60,
    overflow: 'hidden',
  },
  saffronStripe: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 40,
    height: 2,
    backgroundColor: COLORS.patriotic.saffron,
    transform: [{ rotate: '45deg' }],
  },
  greenStripe: {
    position: 'absolute',
    top: 8,
    right: 0,
    width: 40,
    height: 2,
    backgroundColor: COLORS.patriotic.green,
    transform: [{ rotate: '45deg' }],
  },
});

export default GradientBackground;