import React from 'react';
import { Text } from 'react-native-paper';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';
import PlacesScreen from '../screens/owner/PlacesScreen';
import PlaceFormScreen from '../screens/owner/PlaceFormScreen';
import PlaceDetailScreen from '../screens/owner/PlaceDetailScreen';
import RequestsScreen from '../screens/owner/RequestsScreen';
import EarningsScreen from '../screens/owner/EarningsScreen';
import { roleColors } from '../utils/theme';

const accent = roleColors.owner.accent;
const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const headerOptions = {
  headerStyle: { backgroundColor: accent },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' },
};

function screenStack(name, component, title) {
  return function StackScreen() {
    return (
      <Stack.Navigator screenOptions={headerOptions}>
        <Stack.Screen name={name} component={component} options={{ title }} />
      </Stack.Navigator>
    );
  };
}

function PlacesStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="PlacesHome" component={PlacesScreen} options={{ title: '🪧 My Places' }} />
      <Stack.Screen name="PlaceForm" component={PlaceFormScreen} options={({ route }) => ({ title: route.params?.placeId ? 'Edit Place' : 'List New Place' })} />
      <Stack.Screen name="PlaceDetail" component={PlaceDetailScreen} options={{ title: 'Place Details' }} />
    </Stack.Navigator>
  );
}

const RequestsStack = screenStack('RequestsHome', RequestsScreen, '📥 Booking Requests');

const EarningsStack = screenStack('EarningsHome', EarningsScreen, '💰 Earnings');

const NotificationsStack = screenStack('NotificationsHome', NotificationsScreen, 'Notifications');
const ProfileStack = screenStack('ProfileHome', ProfileScreen, 'My Profile');

export default function OwnerTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: '#9aa0a6',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="Places" component={PlacesStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🪧</Text> }} />
      <Tab.Screen name="Requests" component={RequestsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>📥</Text> }} />
      <Tab.Screen name="Earnings" component={EarningsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>💰</Text> }} />
      <Tab.Screen name="Alerts" component={NotificationsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🔔</Text> }} />
      <Tab.Screen name="Profile" component={ProfileStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>👤</Text> }} />
    </Tab.Navigator>
  );
}
