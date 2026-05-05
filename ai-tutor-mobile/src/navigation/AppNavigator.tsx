import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useStore } from '../store/useStore';

// Screens
import { LandingScreen } from '../screens/LandingScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { SignupScreen } from '../screens/SignupScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { SubscriptionScreen } from '../screens/SubscriptionScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { TutorSetupScreen } from '../screens/TutorSetupScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { AdminDashboardScreen } from '../screens/AdminDashboardScreen';

const Stack = createNativeStackNavigator();

export const AppNavigator = () => {
  const { token, user, checkAuth } = useStore();

  useEffect(() => {
    checkAuth();
  }, []);

  const showSetup = token != null && user && (!user.preferred_subject || user.preferred_subject === 'General');

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {token == null ? (
          // Auth Stack
          <>
            <Stack.Screen name="Landing" component={LandingScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
          </>
        ) : (
          // App Stack
          <>
            {showSetup ? (
              <Stack.Screen name="TutorSetup" component={TutorSetupScreen} />
            ) : null}
            <Stack.Screen name="Home" component={HomeScreen} />
            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
            <Stack.Screen name="Subscription" component={SubscriptionScreen} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            {!showSetup ? (
               <Stack.Screen name="TutorSetup" component={TutorSetupScreen} />
            ) : null}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
