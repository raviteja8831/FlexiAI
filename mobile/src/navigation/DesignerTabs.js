import React from 'react';
import { Text } from 'react-native-paper';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import QueueScreen from '../screens/designer/QueueScreen';
import DesignDetailScreen from '../screens/designer/DesignDetailScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';
import { roleColors } from '../utils/theme';

const accent = roleColors.designer.accent;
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

function QueueStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="QueueHome" component={QueueScreen} options={{ title: '🎨 Design Queue' }} />
      <Stack.Screen name="DesignDetail" component={DesignDetailScreen} options={{ title: 'Design Brief' }} />
    </Stack.Navigator>
  );
}

const NotificationsStack = screenStack('NotificationsHome', NotificationsScreen, 'Notifications');
const ProfileStack = screenStack('ProfileHome', ProfileScreen, 'My Profile');

export default function DesignerTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: '#9aa0a6',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="Queue" component={QueueStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🎨</Text> }} />
      <Tab.Screen name="Alerts" component={NotificationsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🔔</Text> }} />
      <Tab.Screen name="Profile" component={ProfileStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>👤</Text> }} />
    </Tab.Navigator>
  );
}
