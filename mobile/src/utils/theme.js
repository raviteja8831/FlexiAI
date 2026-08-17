import { MD3LightTheme } from 'react-native-paper';

// Google Material palette, tuned for an outdoor-advertising marketplace —
// vivid primary + a distinct accent per role (mirrors how Google's own apps
// carry a different accent per product while sharing one Material system).
export const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#1967D2',        // Google Blue
    secondary: '#F9A825',      // Billboard amber — CTAs, highlights
    tertiary: '#188038',       // Google Green — success/positive actions
    background: '#F6F8FC',
    surface: '#ffffff',
    error: '#D93025',          // Google Red
    onPrimary: '#ffffff',
    primaryContainer: '#D2E3FC',
    onPrimaryContainer: '#0B57D0',
  },
};

export const colors = {
  primary: '#1967D2',
  primaryLight: '#4285F4',
  primaryDark: '#0B3D91',
  secondary: '#F9A825',
  tertiary: '#188038',
  background: '#F6F8FC',
  surface: '#ffffff',
  border: '#E1E5EA',
  textPrimary: '#1F2430',
  textSecondary: '#5F6368',
  success: '#188038',
  warning: '#F9AB00',
  error: '#D93025',
  info: '#1967D2',
};

// Distinct accent per role — used for tab-bar/header theming so each
// role's part of the app reads as its own colorful "product" within FlexieAI.
export const roleColors = {
  customer: { accent: '#1967D2', label: 'Customer', icon: '🔎' },   // Google Blue
  owner:    { accent: '#E8710A', label: 'Owner',    icon: '🪧' },   // Billboard orange
  admin:    { accent: '#8430CE', label: 'Admin',    icon: '🛠️' },   // Workspace purple
  designer: { accent: '#12A4AF', label: 'Designer', icon: '🎨' },   // Teal
};

// Flexie type accent chips — cycled by index so the type list stays colorful
// without hardcoding per-slug colors as admins add new types.
export const typeAccentPalette = ['#1967D2', '#E8710A', '#188038', '#8430CE', '#D93025', '#12A4AF'];
