import React from 'react';
import { Text } from 'react-native-paper';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import NotificationsScreen from '../screens/shared/NotificationsScreen';
import ProfileScreen from '../screens/shared/ProfileScreen';
import BrowseScreen from '../screens/customer/BrowseScreen';
import PlaceDetailScreen from '../screens/customer/PlaceDetailScreen';
import BookingRequestScreen from '../screens/customer/BookingRequestScreen';
import MyBookingsScreen from '../screens/customer/MyBookingsScreen';
import BillingScreen from '../screens/customer/BillingScreen';
import DesignReviewScreen from '../screens/customer/DesignReviewScreen';
import DesignReviewDetailScreen from '../screens/customer/DesignReviewDetailScreen';
import { roleColors } from '../utils/theme';

const accent = roleColors.customer.accent;
const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const headerOptions = {
  headerStyle: { backgroundColor: accent },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' },
};

function screenStack(name, component, title, options) {
  return function StackScreen() {
    return (
      <Stack.Navigator screenOptions={headerOptions}>
        <Stack.Screen name={name} component={component} options={{ title, ...options }} />
      </Stack.Navigator>
    );
  };
}

function BrowseStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="BrowseHome" component={BrowseScreen} options={{ title: '🪧 FlexieAI' }} />
      <Stack.Screen name="PlaceDetail" component={PlaceDetailScreen} options={{ title: 'Place Details' }} />
      <Stack.Screen name="BookingRequest" component={BookingRequestScreen} options={{ title: 'Request Booking' }} />
    </Stack.Navigator>
  );
}

function BookingsStack() {
  return (
    <Stack.Navigator screenOptions={headerOptions}>
      <Stack.Screen name="BookingsHome" component={MyBookingsScreen} options={{ title: 'My Bookings' }} />
      <Stack.Screen name="DesignReview" component={DesignReviewScreen} options={{ title: 'Design Reviews' }} />
      <Stack.Screen name="DesignReviewDetail" component={DesignReviewDetailScreen} options={{ title: 'Review Design' }} />
    </Stack.Navigator>
  );
}

const BillingStack = screenStack('BillingHome', BillingScreen, '🧾 Billing');

const NotificationsStack = screenStack('NotificationsHome', NotificationsScreen, 'Notifications');
const ProfileStack = screenStack('ProfileHome', ProfileScreen, 'My Profile');

export default function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: accent,
        tabBarInactiveTintColor: '#9aa0a6',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tab.Screen name="Browse" component={BrowseStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🔎</Text> }} />
      <Tab.Screen name="Bookings" component={BookingsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>📅</Text> }} />
      <Tab.Screen name="Billing" component={BillingStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🧾</Text> }} />
      <Tab.Screen name="Alerts" component={NotificationsStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>🔔</Text> }} />
      <Tab.Screen name="Profile" component={ProfileStack} options={{ tabBarIcon: () => <Text style={{ fontSize: 20 }}>👤</Text> }} />
    </Tab.Navigator>
  );
}
