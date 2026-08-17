import React from 'react';
import { Text } from 'react-native-paper';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import DashboardScreen from '../screens/admin/DashboardScreen';
import MasterDataHubScreen from '../screens/admin/MasterDataHubScreen';
import FlexieTypesScreen from '../screens/admin/FlexieTypesScreen';
import LocationsScreen from '../screens/admin/LocationsScreen';
import NotificationTemplatesScreen from '../screens/admin/NotificationTemplatesScreen';
import SettingsScreen from '../screens/admin/SettingsScreen';
import UsersScreen from '../screens/admin/UsersScreen';
import ApprovalsScreen from '../screens/admin/ApprovalsScreen';
import ReportsScreen from '../screens/admin/ReportsScreen';
import PayoutsScreen from '../screens/admin/PayoutsScreen';
import DesignRequestsScreen from '../screens/admin/DesignRequestsScreen';
import CreateDesignRequestScreen from '../screens/admin/CreateDesignRequestScreen';
import AdminDesignDetailScreen from '../screens/admin/AdminDesignDetailScreen';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';
import { roleColors } from '../utils/theme';

const accent = roleColors.admin.accent;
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

const DashboardStack = screenStack('DashboardHome', DashboardScreen, '🛠️ Admin Dashboard');

const ApprovalsStack = screenStack('ApprovalsHome', ApprovalsScreen, '✅ Approvals');

function MasterDataStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="MasterDataHub" component={MasterDataHubScreen} options={{ title: 'Admin Tools' }} />
      <Stack.Screen name="FlexieTypes" component={FlexieTypesScreen} options={{ title: 'Flexie Types' }} />
      <Stack.Screen name="Locations" component={LocationsScreen} options={{ title: 'Locations' }} />
      <Stack.Screen name="NotificationTemplates" component={NotificationTemplatesScreen} options={{ title: 'Notification Templates' }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Platform Settings' }} />
      <Stack.Screen name="Users" component={UsersScreen} options={{ title: 'Users' }} />
      <Stack.Screen name="Reports" component={ReportsScreen} options={{ title: 'Reports' }} />
      <Stack.Screen name="Payouts" component={PayoutsScreen} options={{ title: 'Owner Payouts' }} />
      <Stack.Screen name="DesignRequests" component={DesignRequestsScreen} options={{ title: 'Design Requests' }} />
      <Stack.Screen name="CreateDesignRequest" component={CreateDesignRequestScreen} options={{ title: 'New Design Brief' }} />
      <Stack.Screen name="AdminDesignDetail" component={AdminDesignDetailScreen} options={{ title: 'Design Request' }} />
    </Stack.Navigator>
  );
}

const NotificationsStack = screenStack('NotificationsHome', NotificationsScreen, 'Notifications');
const ProfileStack = screenStack('ProfileHome', ProfileScreen, 'My Profile');

export default function AdminTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: '#9aa0a6',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>📊</Text> }} />
      <Tab.Screen name="Approvals" component={ApprovalsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>✅</Text> }} />
      <Tab.Screen name="MasterData" component={MasterDataStack} options={{ tabBarLabel: 'Tools', tabBarIcon: () => <Text style={{ fontSize: 20 }}>🗂️</Text> }} />
      <Tab.Screen name="Alerts" component={NotificationsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🔔</Text> }} />
      <Tab.Screen name="Profile" component={ProfileStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>👤</Text> }} />
    </Tab.Navigator>
  );
}
