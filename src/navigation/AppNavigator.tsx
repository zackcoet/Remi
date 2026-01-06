import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import HomeScreen from '../screens/HomeScreen';
import MemoriesScreen from '../screens/MemoriesScreen';
import RemindersScreen from '../screens/RemindersScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CaptureScreen from '../screens/CaptureScreen';
import SetReminderScreen from '../screens/SetReminderScreen';
import NewReminderScreen from '../screens/NewReminderScreen';
import CategoryNotesScreen from '../screens/CategoryNotesScreen';
import EditMemoryScreen from '../screens/EditMemoryScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import EditEntryScreen from '../screens/EditEntryScreen';
import EditSectionScreen from '../screens/EditSectionScreen';
import UploadImportScreen from '../screens/UploadImportScreen';
import EmailPreviewScreen from '../screens/EmailPreviewScreen';
import ImportContactsScreen from '../screens/ImportContactsScreen';
import ImportContactsPreviewScreen from '../screens/ImportContactsPreviewScreen';
import ImportCalendarScreen from '../screens/ImportCalendarScreen';
import ImportGmailScreen from '../screens/ImportGmailScreen';
import CreateCategoryScreen from '../screens/CreateCategoryScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import HelpSupportScreen from '../screens/HelpSupportScreen';
import TestFirebase from '../screens/TestFirebase';
import AskRemiScreen from '../screens/AskRemiScreen';
import { Colors } from '../constants/colors';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

const TabNavigator = () => {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Memories') {
            iconName = focused ? 'grid' : 'grid-outline';
          } else if (route.name === 'Reminders') {
            iconName = focused ? 'alarm' : 'alarm-outline';
          } else {
            iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={26} color={color} />;
        },
        tabBarActiveTintColor: '#000',
        tabBarInactiveTintColor: Colors.textSecondary,
        tabBarStyle: {
          position: 'absolute',
          height: 80,
          bottom: 10,
          borderTopWidth: 0,
          borderRadius: 24,
          backgroundColor: Colors.white,
          elevation: 10,
          shadowColor: Colors.shadow,
          shadowOffset: {
            width: 0,
            height: -2,
          },
          shadowOpacity: 0.1,
          shadowRadius: 8,
          paddingBottom: 20,
          paddingTop: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '500',
        },
        headerStyle: {
          backgroundColor: Colors.white,
          borderBottomColor: Colors.border,
        },
        headerTitleStyle: {
          color: Colors.textPrimary,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{ 
          title: 'Home',
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="Memories" 
        component={MemoriesScreen} 
        options={{ 
          title: 'Memories',
          headerShown: false,
        }}
      />
      <Tab.Screen 
        name="Reminders" 
        component={RemindersScreen} 
        options={{ 
          title: 'Reminders',
          headerShown: false,
        }}
      />
    </Tab.Navigator>
  );
};

const AppNavigator = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: Colors.white,
            borderBottomColor: Colors.border,
          },
          headerTitleStyle: {
            color: Colors.textPrimary,
            fontWeight: '600',
          },
          cardStyle: {
            backgroundColor: Colors.background,
          },
        }}
      >
        <Stack.Screen 
          name="Main" 
          component={TabNavigator} 
          options={{ headerShown: false }}
        />
        <Stack.Screen 
          name="Capture" 
          component={CaptureScreen} 
          options={{ 
            title: 'Capture Thought',
            presentation: 'modal',
          }}
        />
        <Stack.Screen 
          name="SetReminder" 
          component={SetReminderScreen} 
          options={{ 
            title: 'Set New Reminder',
          }}
        />
        <Stack.Screen 
          name="NewReminder" 
          component={NewReminderScreen} 
          options={{ 
            title: 'New Reminder',
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="EditMemory" 
          component={EditMemoryScreen} 
          options={{ 
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="EditProfile" 
          component={EditProfileScreen} 
          options={{ 
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="EditEntry" 
          component={EditEntryScreen} 
          options={{ 
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen 
          name="EditSection" 
          component={EditSectionScreen} 
          options={{ 
            headerShown: false,
            presentation: 'card',
          }}
        />
        <Stack.Screen 
          name="UploadImport" 
          component={UploadImportScreen} 
          options={{ 
            headerShown: false,
            presentation: 'card',
          }}
        />
                <Stack.Screen
                  name="EmailPreview"
                  component={EmailPreviewScreen}
                  options={{
                    headerShown: false,
                    presentation: 'card',
                  }}
                />
                <Stack.Screen
                  name="ImportContacts"
                  component={ImportContactsScreen}
                  options={{
                    headerShown: false,
                    presentation: 'card',
                  }}
                />
                <Stack.Screen
                  name="ImportContactsPreview"
                  component={ImportContactsPreviewScreen}
                  options={{
                    headerShown: false,
                    presentation: 'card',
                  }}
                />
                <Stack.Screen
                  name="ImportCalendar"
                  component={ImportCalendarScreen}
                  options={{
                    headerShown: false,
                    presentation: 'card',
                  }}
                />
                <Stack.Screen
                  name="ImportGmail"
                  component={ImportGmailScreen}
                  options={{
                    headerShown: false,
                    presentation: 'card',
                  }}
                />
        <Stack.Screen 
          name="CreateCategory" 
          component={CreateCategoryScreen} 
          options={{ 
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen 
          name="CategoryNotes" 
          component={CategoryNotesScreen} 
          options={{ 
            title: 'Category Notes',
            headerShown: false,
          }}
        />
        <Stack.Screen 
          name="PrivacyPolicy" 
          component={PrivacyPolicyScreen} 
          options={{ 
            headerShown: false,
            presentation: 'modal',
          }}
        />
        <Stack.Screen 
          name="Profile" 
          component={ProfileScreen} 
          options={{ 
            title: 'Profile & Settings',
            presentation: 'card',
          }}
        />
        <Stack.Screen 
          name="HelpSupport" 
          component={HelpSupportScreen} 
          options={{ 
            title: 'Help & Support',
            presentation: 'card',
          }}
        />
        <Stack.Screen 
          name="TestFirebase" 
          component={TestFirebase} 
          options={{ 
            title: 'Firebase Test',
          }}
        />
        <Stack.Screen 
          name="AskRemi" 
          component={AskRemiScreen} 
          options={{ 
            headerShown: false,
            presentation: 'card',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default AppNavigator;
