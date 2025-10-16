export const Colors = {
  // Primary purple palette
  primary: '#8B5CF6',
  primaryLight: '#A78BFA',
  primaryDark: '#7C3AED',
  
  // Secondary colors
  secondary: '#06B6D4',
  secondaryLight: '#67E8F9',
  secondaryDark: '#0891B2',
  
  // Neutral palette
  white: '#FFFFFF',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  
  // Text colors
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textLight: '#9CA3AF',
  
  // Status colors
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
  
  // Shadows and borders
  shadow: 'rgba(0, 0, 0, 0.1)',
  border: '#E5E7EB',
  divider: '#F3F4F6',
  
  // Tag colors
  tagBackground: '#FEF3C7',
  tagText: '#92400E',
  
  // Capture button
  captureButton: '#06B6D4',
  captureButtonPressed: '#0891B2',
  
  // Voice recording
  recording: '#EF4444',
  recordingBackground: '#FEE2E2',
  
  // Category colors
  work: '#3B82F6',
  personal: '#10B981',
  health: '#EC4899',
  ideas: '#F59E0B',
  shopping: '#F97316',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const BorderRadius = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  round: 50,
};

export const Typography = {
  h1: {
    fontSize: 32,
    fontWeight: '700' as const,
    lineHeight: 40,
  },
  h2: {
    fontSize: 24,
    fontWeight: '600' as const,
    lineHeight: 32,
  },
  h3: {
    fontSize: 20,
    fontWeight: '600' as const,
    lineHeight: 28,
  },
  body: {
    fontSize: 16,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  caption: {
    fontSize: 14,
    fontWeight: '400' as const,
    lineHeight: 20,
  },
  small: {
    fontSize: 12,
    fontWeight: '400' as const,
    lineHeight: 16,
  },
};
