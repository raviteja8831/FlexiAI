import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import { Provider as ReduxProvider, useDispatch, useSelector } from 'react-redux';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import { Text } from 'react-native-paper';

import store from './src/store';
import { loadStoredAuth } from './src/store/authSlice';
import { theme, colors } from './src/utils/theme';
import { SnackbarProvider } from './src/components/SnackbarProvider';

import LoginScreen from './src/screens/shared/LoginScreen';
import OnboardingScreen from './src/screens/shared/OnboardingScreen';
import CustomerTabs from './src/navigation/CustomerTabs';
import OwnerTabs from './src/navigation/OwnerTabs';
import AdminTabs from './src/navigation/AdminTabs';
import DesignerTabs from './src/navigation/DesignerTabs';

const Stack = createStackNavigator();
const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 1000 * 60 * 5 } } });

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
    </Stack.Navigator>
  );
}

const ROLE_TABS = { customer: CustomerTabs, owner: OwnerTabs, admin: AdminTabs, designer: DesignerTabs };

function RootNavigator() {
  const dispatch = useDispatch();
  const { isAuthenticated, loaded, user } = useSelector((s) => s.auth);

  useEffect(() => { dispatch(loadStoredAuth()); }, []);

  if (!loaded) return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary }}>
      <Text style={{ fontSize: 64 }}>🪧</Text>
      <ActivityIndicator color="#fff" size="large" style={{ marginTop: 16 }} />
    </View>
  );

  // New user = name still equals the phone-number placeholder set at OTP signup
  const needsOnboarding = isAuthenticated && user && (user.name === user.phone || !user.name);
  const RoleTabs = user?.role ? ROLE_TABS[user.role] : null;

  return (
    <NavigationContainer>
      {!isAuthenticated ? (
        <AuthStack />
      ) : needsOnboarding || !RoleTabs ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        </Stack.Navigator>
      ) : (
        <RoleTabs />
      )}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ReduxProvider store={store}>
        <QueryClientProvider client={queryClient}>
          <PaperProvider theme={theme}>
            <StatusBar style="light" backgroundColor={colors.primary} />
            <SnackbarProvider>
              <RootNavigator />
            </SnackbarProvider>
          </PaperProvider>
        </QueryClientProvider>
      </ReduxProvider>
    </GestureHandlerRootView>
  );
}
