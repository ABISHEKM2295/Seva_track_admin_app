// Patriotic Theme for Government of Jharkhand Municipal Services
export const COLORS = {
  // Primary Indian Flag Colors
  primary: '#FF9933', // Saffron
  secondary: '#FFFFFF', // White
  tertiary: '#138808', // Green
  
  // Government Blues
  governmentBlue: '#003366',
  lightBlue: '#4A90E2',
  
  // Status Colors
  success: '#28A745',
  warning: '#FFC107',
  danger: '#DC3545',
  info: '#17A2B8',
  
  // Neutral Colors
  background: '#F8F9FA',
  surface: '#FFFFFF',
  text: {
    primary: '#212529',
    secondary: '#6C757D',
    light: '#ADB5BD',
    white: '#FFFFFF',
  },
  
  // Department Colors
  departments: {
    water: '#2196F3',
    drainage: '#4CAF50',
    electrical: '#FF9800',
    road: '#9C27B0',
    others: '#607D8B',
  },
  
  // Gradients
  gradients: {
    primary: ['#FF9933', '#FFFFFF', '#138808'],
    government: ['#003366', '#4A90E2'],
    success: ['#28A745', '#20C997'],
    warning: ['#FFC107', '#FFD700'],
  },
};

export const FONTS = {
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
  weights: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BORDER_RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 50,
};

export const SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.22,
    shadowRadius: 2.22,
    elevation: 3,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 8,
  },
};

export const GOVERNMENT_THEME = {
  colors: COLORS,
  fonts: FONTS,
  spacing: SPACING,
  borderRadius: BORDER_RADIUS,
  shadows: SHADOWS,
};

export default GOVERNMENT_THEME;
