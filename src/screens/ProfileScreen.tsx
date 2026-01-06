import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { doc, updateDoc, deleteDoc, collection, getDocs, query } from 'firebase/firestore';
import { auth, db } from '../config/firebaseConfig';
import { deleteUser, signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import SettingsDropdown from '../components/SettingsDropdown';
import { NotificationService } from '../services/notificationService';
import { StorageService } from '../services/storageService';
import { SettingsService } from '../services/settingsService';
import { updateDailyBriefSettings } from '../services/dailyBriefScheduler';
import { Switch, TextInput } from 'react-native';

const ProfileScreen = () => {
  const navigation = useNavigation();
  const [isLoading, setIsLoading] = useState(false);
  const [dailyBriefEnabled, setDailyBriefEnabled] = useState(true);
  const [dailyBriefTime, setDailyBriefTime] = useState('09:00');
  const [settingsLoaded, setSettingsLoaded] = useState(false);

  // Load Daily Brief settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const settings = await SettingsService.loadSettings();
        setDailyBriefEnabled(settings.notifications.dailyBrief.enabled);
        setDailyBriefTime(settings.notifications.dailyBrief.time);
        setSettingsLoaded(true);
      } catch (error) {
        console.error('Error loading Daily Brief settings:', error);
        setSettingsLoaded(true);
      }
    };
    loadSettings();
  }, []);

  const handleDailyBriefToggle = async (value: boolean) => {
    try {
      setDailyBriefEnabled(value);
      await updateDailyBriefSettings(value, dailyBriefTime);
    } catch (error) {
      console.error('Error updating Daily Brief toggle:', error);
      // Revert on error
      setDailyBriefEnabled(!value);
    }
  };

  const handleTimeChange = async (time: string) => {
    // Validate time format (HH:mm)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(time)) {
      return; // Invalid format, don't update
    }

    try {
      setDailyBriefTime(time);
      if (dailyBriefEnabled) {
        await updateDailyBriefSettings(true, time);
      }
    } catch (error) {
      console.error('Error updating Daily Brief time:', error);
    }
  };

  const handleDeleteProfile = () => {
    Alert.alert(
      'Delete Profile',
      'Are you sure you want to delete your profile? This will permanently delete all your data including notes, reminders, categories, and account information. This action cannot be undone.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            // Second confirmation
            Alert.alert(
              'Final Confirmation',
              'This will permanently delete all your data. Are you absolutely sure?',
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                },
                {
                  text: 'Yes, Delete Everything',
                  style: 'destructive',
                  onPress: async () => {
                    setIsLoading(true);
                    try {
                      const user = auth.currentUser;
                      if (!user) {
                        Alert.alert('Error', 'No user found. Please sign in again.');
                        setIsLoading(false);
                        return;
                      }

                      // 1. Cancel all notifications
                      await NotificationService.cancelAllNotifications();

                      // 2. Delete all reminders from Firestore
                      try {
                        const remindersQuery = query(collection(db, 'reminders'));
                        const remindersSnapshot = await getDocs(remindersQuery);
                        const deleteReminderPromises = remindersSnapshot.docs.map(doc => deleteDoc(doc.ref));
                        await Promise.all(deleteReminderPromises);
                        console.log('Deleted all reminders from Firestore');
                      } catch (error) {
                        console.error('Error deleting reminders from Firestore:', error);
                      }

                      // 3. Delete all categories from Firestore
                      try {
                        const categoriesQuery = query(collection(db, 'categories'));
                        const categoriesSnapshot = await getDocs(categoriesQuery);
                        const deleteCategoryPromises = categoriesSnapshot.docs.map(doc => deleteDoc(doc.ref));
                        await Promise.all(deleteCategoryPromises);
                        console.log('Deleted all categories from Firestore');
                      } catch (error) {
                        console.error('Error deleting categories from Firestore:', error);
                      }

                      // 4. Delete user document from Firestore
                      try {
                        const userDocRef = doc(db, 'users', user.uid);
                        await deleteDoc(userDocRef);
                        console.log('Deleted user document from Firestore');
                      } catch (error) {
                        console.error('Error deleting user document from Firestore:', error);
                      }

                      // 5. Clear all local storage
                      try {
                        await AsyncStorage.multiRemove([
                          'remi_notes',
                          'remi_reminders',
                          'remi_user',
                          'remi_sync_enabled',
                          'remi_last_sync',
                          'remi_settings',
                        ]);
                        console.log('Cleared all local storage');
                      } catch (error) {
                        console.error('Error clearing local storage:', error);
                      }

                      // 6. Delete Firebase Auth account
                      try {
                        await deleteUser(user);
                        console.log('Deleted Firebase Auth account');
                      } catch (error: any) {
                        console.error('Error deleting Firebase Auth account:', error);
                        // If deleteUser fails, try to sign out anyway
                        if (error.code === 'auth/requires-recent-login') {
                          Alert.alert(
                            'Re-authentication Required',
                            'For security reasons, please sign in again and then try deleting your profile.',
                            [
                              {
                                text: 'OK',
                                onPress: async () => {
                                  await signOut(auth);
                                },
                              },
                            ]
                          );
                          setIsLoading(false);
                          return;
                        }
                      }

                      // 7. Sign out (this will trigger navigation to AuthScreen)
                      await signOut(auth);

                      Alert.alert('Profile Deleted', 'Your profile and all data have been permanently deleted.');
                    } catch (error: any) {
                      console.error('Error deleting profile:', error);
                      Alert.alert(
                        'Error',
                        'Failed to delete profile. Please try again or contact support.'
                      );
                      setIsLoading(false);
                    }
                  },
                },
              ]
            );
          },
        },
      ]
    );
  };


  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.profileImageContainer}>
            <View style={styles.profileImage}>
              <Ionicons name="person" size={32} color={Colors.primary} />
            </View>
          </View>
          <Text style={styles.title}>Profile</Text>
        </View>

        {/* Settings Sections */}
        <View style={styles.settingsContainer}>
          {/* Daily Brief */}
          <SettingsDropdown title="Daily Brief" icon="notifications-outline">
            <View style={styles.sectionContent}>
              <View style={styles.toggleItem}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleLabel}>Enable Daily Brief</Text>
                  <Text style={styles.toggleDescription}>
                    Receive one calm notification per day with your most important reminders and upcoming birthdays.
                  </Text>
                </View>
                <Switch
                  value={dailyBriefEnabled}
                  onValueChange={handleDailyBriefToggle}
                  trackColor={{ false: Colors.border, true: Colors.primary }}
                  thumbColor={Colors.white}
                />
              </View>
              
              {dailyBriefEnabled && (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Delivery Time</Text>
                  <TextInput
                    style={styles.timeInput}
                    value={dailyBriefTime}
                    onChangeText={handleTimeChange}
                    placeholder="09:00"
                    placeholderTextColor={Colors.textLight}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                  <Text style={styles.inputHelper}>
                    Set the time you'd like to receive your Daily Brief (24-hour format)
                  </Text>
                </View>
              )}
            </View>
          </SettingsDropdown>

          {/* Privacy & Security */}
          <SettingsDropdown title="Privacy & Security" icon="shield-outline">
            <View style={styles.sectionContent}>
              <TouchableOpacity 
                style={styles.linkItem}
                onPress={() => navigation.navigate('PrivacyPolicy' as never)}
              >
                <Text style={styles.linkText}>View Privacy Policy</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
              </TouchableOpacity>
            </View>
          </SettingsDropdown>

          {/* Delete Profile */}
          <View style={styles.deleteSection}>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDeleteProfile}
              activeOpacity={0.8}
            >
              <Ionicons name="trash-outline" size={20} color={Colors.error} />
              <Text style={styles.deleteButtonText}>Delete Profile</Text>
            </TouchableOpacity>
            <Text style={styles.deleteWarning}>
              This will permanently delete all your data and cannot be undone.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 20,
    paddingBottom: Spacing.xl,
  },
  profileImageContainer: {
    marginBottom: Spacing.md,
  },
  profileImage: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.white,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
  },
  settingsContainer: {
    paddingHorizontal: 24,
    paddingBottom: Spacing.xl,
  },
  sectionContent: {
    paddingTop: Spacing.xs,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  inputLabel: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginBottom: Spacing.xs,
  },
  input: {
    backgroundColor: '#F6F6F6',
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  linkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  linkText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '500',
  },
  toggleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.md,
  },
  toggleInfo: {
    flex: 1,
    marginRight: Spacing.md,
  },
  toggleLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: 2,
  },
  toggleDescription: {
    ...Typography.caption,
    color: Colors.textSecondary,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: Colors.success,
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  saveButtonText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
    marginLeft: Spacing.sm,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  deleteSection: {
    marginTop: Spacing.xl,
    paddingTop: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderWidth: 2,
    borderColor: Colors.error,
    marginBottom: Spacing.sm,
  },
  deleteButtonText: {
    ...Typography.body,
    color: Colors.error,
    fontWeight: '600',
    marginLeft: Spacing.sm,
  },
  deleteWarning: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: Spacing.md,
  },
  timeInput: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    ...Typography.body,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  inputHelper: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontSize: 12,
  },
});

export default ProfileScreen;
