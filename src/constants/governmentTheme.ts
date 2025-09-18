// Government of India Official Color Scheme and Theme Constants

export const GovernmentColors = {
  // Indian Tricolor
  saffron: '#FF9933',      // Saffron - Courage and sacrifice
  white: '#FFFFFF',        // White - Truth and peace
  green: '#138808',        // Green - Faith and chivalry
  navy: '#000080',         // Navy Blue - Official government blue
  
  // Primary Government Colors
  primary: '#FF9933',      // Saffron
  secondary: '#000080',    // Navy Blue
  accent: '#138808',       // Green
  
  // Functional Colors
  background: '#F8F9FA',   // Light grey background
  surface: '#FFFFFF',      // White surface
  card: '#FFFFFF',         // Card background
  
  // Text Colors
  textPrimary: '#1A1A1A',  // Dark text
  textSecondary: '#666666', // Grey text
  textLight: '#999999',    // Light grey text
  textWhite: '#FFFFFF',    // White text
  
  // Status Colors (Government Standard)
  success: '#138808',      // Green for success
  warning: '#FF9933',      // Saffron for warning
  error: '#DC3545',        // Red for error
  info: '#000080',         // Navy for info
  
  // Department Colors
  water: '#2196F3',        // Blue
  drainage: '#4CAF50',     // Green
  electrical: '#FF9800',   // Orange
  road: '#F44336',         // Red
  others: '#9C27B0',       // Purple
  
  // Priority Colors
  high: '#DC3545',         // Red
  medium: '#FF9933',       // Saffron
  low: '#138808',          // Green
  
  // Status Colors
  pending: '#FF9800',      // Orange
  assigned: '#2196F3',     // Blue
  inProgress: '#9C27B0',   // Purple
  resolved: '#4CAF50',     // Green
  
  // UI Elements
  border: '#E0E0E0',       // Light border
  divider: '#F0F0F0',      // Divider
  shadow: '#000000',       // Shadow
  overlay: 'rgba(0, 0, 0, 0.5)', // Overlay
};

export const GovernmentFonts = {
  // Font Sizes (Government Standard)
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 20,
  xxxl: 24,
  title: 28,
  heading: 32,
  
  // Font Weights
  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
  extrabold: '800' as const,
};

export const GovernmentSpacing = {
  // Spacing Scale (Government Standard)
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  
  // Component Spacing
  cardPadding: 16,
  screenPadding: 20,
  sectionSpacing: 24,
  buttonPadding: 12,
};

export const GovernmentBorderRadius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 9999,
};

export const GovernmentShadows = {
  small: {
    shadowColor: GovernmentColors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  medium: {
    shadowColor: GovernmentColors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 5,
  },
  large: {
    shadowColor: GovernmentColors.shadow,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const GovernmentGradients = {
  tricolor: [GovernmentColors.saffron, GovernmentColors.white, GovernmentColors.green],
  patriotic: [GovernmentColors.saffron, GovernmentColors.white, GovernmentColors.white, GovernmentColors.green],
  government: [GovernmentColors.background, GovernmentColors.surface, '#F0F8FF'],
  primary: [GovernmentColors.primary, '#FFB366'],
  secondary: [GovernmentColors.secondary, '#3366CC'],
  success: [GovernmentColors.success, '#4CAF50'],
};

// Government Department Icons
export const DepartmentIcons = {
  water: 'water',
  drainage: 'layers',
  electrical: 'flash',
  road: 'car',
  others: 'construct',
  municipality: 'business',
  admin: 'shield-checkmark',
  field: 'person-circle',
};

// Government Status Icons
export const StatusIcons = {
  pending: 'time',
  assigned: 'person-add',
  inProgress: 'sync',
  resolved: 'checkmark-circle',
  high: 'alert-circle',
  medium: 'warning',
  low: 'information-circle',
};

// Government App Configuration
export const GovernmentConfig = {
  appName: 'Jharkhand Municipality',
  fullAppName: 'Government of Jharkhand - Municipal Services',
  tagline: 'Digital India Initiative',
  version: '1.0.0',
  ministry: 'Ministry of Housing and Urban Affairs',
  state: 'Government of Jharkhand',
  
  // Government Branding
  emblem: '🇮🇳', // Indian Flag Emoji (replace with actual emblem)
  logo: '🏛️',   // Government Building Emoji (replace with actual logo)
  
  // Contact Information
  helpline: '1800-XXX-XXXX',
  email: 'support@jharkhand.gov.in',
  website: 'https://jharkhand.gov.in',
  
  // Legal
  copyright: '© 2024 Government of Jharkhand. All rights reserved.',
  disclaimer: 'This is an official government application.',
};

// Default export for complete theme
export default {
  colors: GovernmentColors,
  fonts: GovernmentFonts,
  spacing: GovernmentSpacing,
  borderRadius: GovernmentBorderRadius,
  shadows: GovernmentShadows,
  gradients: GovernmentGradients,
  icons: { ...DepartmentIcons, ...StatusIcons },
  config: GovernmentConfig,
};
