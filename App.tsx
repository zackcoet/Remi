import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { onAuthStateChanged } from 'firebase/auth';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import * as Notifications from 'expo-notifications';

import AppNavigator from './src/navigation/AppNavigator';
import { AppProvider } from './src/context/AppContext';
import OnboardingScreen from './src/screens/OnboardingScreen';
import AuthScreen from './src/screens/AuthScreen';
import { auth } from './src/config/firebaseConfig';
import { Colors } from './src/constants/colors';
import { NotificationService } from './src/services/notificationService';
import { testOpenAiConnection } from './src/services/openAiService';
import { initializeDailyBrief } from './src/services/dailyBriefScheduler';

export default function App() {
  // TEMPORARY: Bypass Firebase authentication
  const BYPASS_AUTH = true;
  
  const [isFirstLaunch, setIsFirstLaunch] = useState<boolean | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkFirstLaunch();
    
    // TEMPORARY: Bypass Firebase auth if flag is set
    if (BYPASS_AUTH) {
      setIsAuthenticated(true);
      setIsLoading(false);
    } else {
      // Listen for auth state changes
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        setIsAuthenticated(!!user);
        setIsLoading(false);
      });
    }

    // Set up notification handlers
    Notifications.setNotificationHandler({
      handleNotification: async (notification) => {
        // Daily Brief notifications are silent and calm
        const isDailyBrief = notification.request.content.data?.type === 'daily_brief';
        
        return {
          shouldShowAlert: true,
          shouldPlaySound: !isDailyBrief, // No sound for Daily Brief
          shouldSetBadge: !isDailyBrief, // No badge for Daily Brief
        };
      },
    });

    // Set up notification listeners
    const notificationListeners = NotificationService.setupNotificationListeners(
      async (notification) => {
        console.log('Notification received:', notification);
        
        // Handle Daily Brief notification
        if (notification.request.content.data?.type === 'daily_brief') {
          // Mark as sent and reschedule for tomorrow
          const { markDailyBriefSent } = await import('./src/services/dailyBriefScheduler');
          await markDailyBriefSent();
        }
      },
      (response) => {
        console.log('Notification tapped:', response);
        // Daily Brief notifications open the Home screen (default behavior)
        // No special navigation needed
      }
    );

    // Test OpenAI connection on startup
    const runTest = async () => {
      // TEMPORARY DEBUG: Log before OpenAI test
      console.log("OPENAI KEY PREFIX (App.tsx):", process.env.EXPO_PUBLIC_OPENAI_API_KEY?.slice(0, 10));
      try {
        await testOpenAiConnection();
      } catch (error) {
        console.error("❌ OpenAI connection test failed:", error);
      }
    };
    runTest();

    // Initialize Daily Brief scheduling
    initializeDailyBrief();

    return () => {
      // Only unsubscribe from auth if not bypassing
      if (!BYPASS_AUTH) {
        // Note: unsubscribe is not accessible here, but Firebase cleanup happens automatically
      }
      notificationListeners.removeReceivedListener();
      notificationListeners.removeResponseListener();
    };
  }, []);

  const checkFirstLaunch = async () => {
    try {
      const hasLaunched = await AsyncStorage.getItem('hasLaunched');
      setIsFirstLaunch(hasLaunched === null);
    } catch (error) {
      console.error('Error checking first launch:', error);
      setIsFirstLaunch(true);
    }
  };

  const handleOnboardingComplete = async () => {
    try {
      await AsyncStorage.setItem('hasLaunched', 'true');
      setIsFirstLaunch(false);
    } catch (error) {
      console.error('Error saving launch status:', error);
      setIsFirstLaunch(false);
    }
  };

  // Show loading screen while checking auth state
  if (isLoading || isFirstLaunch === null) {
    return (
      <SafeAreaProvider>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
        <StatusBar style="auto" />
      </SafeAreaProvider>
    );
  }

  // Show onboarding on first launch
  if (isFirstLaunch) {
    return (
      <SafeAreaProvider>
        <OnboardingScreen onComplete={handleOnboardingComplete} />
        <StatusBar style="auto" />
      </SafeAreaProvider>
    );
  }

  // TEMPORARY: Skip auth screen if bypass is enabled
  // Show auth screen if not authenticated
  if (!BYPASS_AUTH && !isAuthenticated) {
    return (
      <SafeAreaProvider>
        <AuthScreen />
        <StatusBar style="auto" />
      </SafeAreaProvider>
    );
  }

  // Show main app if authenticated
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppNavigator />
        <StatusBar style="auto" />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
});
