// Authentic Indian Patriotic Theme for Government of Jharkhand Municipal Services
export const COLORS = {
  // Authentic Indian Flag Colors
  primary: '#FF9933', // Authentic Saffron
  secondary: '#FFFFFF', // Pure White (Indian Flag)
  tertiary: '#138808', // Authentic Green
  
  // Government Colors - Using Indian palette only
  governmentSaffron: '#FF9933', // Saffron for government elements
  governmentWhite: '#FFFFFF', // White for government elements
  ashokChakra: '#000080', // Navy Blue only for Ashok Chakra
  
  // Enhanced Status Colors
  success: '#38A169', // Professional Green
  warning: '#D69E2E', // Golden Yellow
  danger: '#E53E3E', // Professional Red
  info: '#3182CE', // Professional Blue
  
  // Professional Neutral Colors
  background: '#F7FAFC', // Light Gray-Blue
  surface: '#FFFFFF',
  cardBackground: '#FEFEFE',
  
  // Enhanced Text Colors for Better Visibility (Indian Colors Only)
  text: {
    primary: '#000000', // Pure Black (excellent contrast)
    secondary: '#333333', // Dark Gray
    light: '#666666', // Medium Gray
    white: '#FFFFFF',
    onPrimary: '#FFFFFF', // White text on saffron
    onSecondary: '#000000', // Black text on white
    onTertiary: '#FFFFFF', // White text on green
    onSurface: '#000000', // Black text on light surfaces
    patriotic: '#FF9933', // Saffron for patriotic elements
    government: '#138808', // Green for government text
  },
  
  // Professional Department Colors
  departments: {
    water: '#2B6CB0', // Professional Blue
    drainage: '#38A169', // Professional Green
    electrical: '#D69E2E', // Professional Orange
    road: '#805AD5', // Professional Purple
    others: '#4A5568', // Professional Gray
  },
  
  // Authentic Indian Gradients
  gradients: {
    primary: ['#FF9933', '#FFB366'], // Authentic Saffron gradient
    secondary: ['#FFFFFF', '#F8F8F8'], // White gradient
    tertiary: ['#138808', '#16A085'], // Authentic Green gradient
    government: ['#FF9933', '#FFFFFF', '#138808'], // Tricolor gradient
    patriotic: ['#FF9933', '#FFFFFF', '#138808'], // Authentic Tricolor
    success: ['#138808', '#16A085'], // Green gradient
    warning: ['#FF9933', '#FFB366'], // Saffron gradient
    info: ['#FFFFFF', '#F8F8F8'], // White gradient
  },
  
  // Authentic Indian Patriotic Colors
  patriotic: {
    saffron: '#FF9933', // Authentic Saffron
    white: '#FFFFFF',   // Pure White
    green: '#138808',   // Authentic Green
    ashokChakra: '#000080', // Navy Blue (only for Ashok Chakra)
    gold: '#FFD700',    // Golden accents
  },
};

export const FONTS = {
  // Professional Font Sizes
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 19,
    xxl: 22,
    xxxl: 28,
    title: 24,
    header: 20,
    subheader: 18,
    body: 15,
    caption: 12,
  },
  
  // Professional Font Weights
  weights: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
    extrabold: '800' as const,
  },
  
  // Professional Font Families (for government applications)
  families: {
    primary: 'System', // System default for best readability
    secondary: 'System', // Consistent across platform
    monospace: 'Courier New', // For codes and IDs
  },
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  
  // Professional spacing for government UI
  card: 16,
  section: 24,
  screen: 20,
  header: 16,
  button: 12,
};

export const BORDER_RADIUS = {
  xs: 2,
  sm: 4,
  md: 6,
  lg: 8,
  xl: 12,
  xxl: 16,
  round: 50,
  
  // Professional border radius for government UI
  card: 8,
  button: 6,
  input: 4,
  modal: 12,
};

export const SHADOWS = {
  // Professional shadow system
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
  small: {
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  medium: {
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
  },
  large: {
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 8,
  },
  
  // Professional card shadows
  card: {
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  
  // Professional button shadows
  button: {
    shadowColor: '#1A202C',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },
};

// Professional UI Constants
export const UI_CONSTANTS = {
  // Header heights
  headerHeight: 60,
  tabBarHeight: 50,
  statusBarHeight: 24,
  
  // Button dimensions
  buttonHeight: 44,
  buttonMinWidth: 120,
  iconButtonSize: 40,
  
  // Input dimensions
  inputHeight: 44,
  textAreaMinHeight: 100,
  
  // Card dimensions
  cardMinHeight: 80,
  avatarSize: 40,
  
  // Animation durations
  animationDuration: 300,
  shortAnimation: 150,
  longAnimation: 500,
};

// Professional Government Theme
export const GOVERNMENT_THEME = {
  colors: COLORS,
  fonts: FONTS,
  spacing: SPACING,
  borderRadius: BORDER_RADIUS,
  shadows: SHADOWS,
  ui: UI_CONSTANTS,
  
  // Theme variants for different contexts
  variants: {
    light: {
      background: COLORS.background,
      surface: COLORS.surface,
      text: COLORS.text.primary,
    },
    dark: {
      background: COLORS.tertiary,
      surface: COLORS.secondary,
      text: COLORS.text.white,
    },
    patriotic: {
      background: COLORS.patriotic.white,
      surface: COLORS.surface,
      text: COLORS.text.primary,
      accent: COLORS.patriotic.saffron,
    },
  },
};

export default GOVERNMENT_THEME;
