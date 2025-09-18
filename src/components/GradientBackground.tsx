import React from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

interface GradientBackgroundProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'patriotic' | 'government';
}

const GradientBackground: React.FC<GradientBackgroundProps> = ({ 
  children, 
  variant = 'government' 
}) => {
  const getGradientColors = () => {
    switch (variant) {
      case 'primary':
        return ['#FF9933', '#FFFFFF', '#138808']; // Indian Tricolor
      case 'secondary':
        return ['#000080', '#FFFFFF', '#000080']; // Navy Blue to White
      case 'patriotic':
        return ['#FF9933', '#FFFFFF', '#FFFFFF', '#138808']; // Tricolor gradient
      case 'government':
      default:
        return ['#F8F9FA', '#FFFFFF', '#F0F8FF']; // Clean government look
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
        {/* Government Header Accent */}
        <View style={styles.headerAccent} />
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
    height: 4,
    backgroundColor: '#FF9933', // Saffron accent
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
});

export default GradientBackground;