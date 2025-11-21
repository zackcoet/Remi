import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  ActivityIndicator,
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
import { SettingsService, UserSettings } from '../services/settingsService';
import { NotificationService } from '../services/notificationService';
import { StorageService } from '../services/storageService';

const ProfileScreen = () => {
  const navigation = useNavigation();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [editedPersonalInfo, setEditedPersonalInfo] = useState<UserSettings['personalInfo'] | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const userSettings = await SettingsService.loadSettings();
      setSettings(userSettings);
      setEditedPersonalInfo(userSettings.personalInfo);
      setHasUnsavedChanges(false);
    } catch (error) {
      console.error('Error loading settings:', error);
      Alert.alert('Error', 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePersonalInfoChange = (field: keyof UserSettings['personalInfo'], value: string) => {
    if (!settings || !editedPersonalInfo) return;
    
    // Update the edited personal info
    const updatedPersonalInfo = { ...editedPersonalInfo, [field]: value };
    setEditedPersonalInfo(updatedPersonalInfo);
    
    // Check if there are unsaved changes
    const hasChanges = JSON.stringify(updatedPersonalInfo) !== JSON.stringify(settings.personalInfo);
    setHasUnsavedChanges(hasChanges);
  };

  const handleSavePersonalInfo = async () => {
    if (!settings || !editedPersonalInfo || !hasUnsavedChanges) return;
    
    setIsSaving(true);
    
    try {
      // Save to local storage
      await SettingsService.updatePersonalInfo(editedPersonalInfo);
      
      // Save to Firebase
      const user = auth.currentUser;
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, {
          firstName: editedPersonalInfo.firstName,
          lastName: editedPersonalInfo.lastName,
          phoneNumber: editedPersonalInfo.phoneNumber,
          email: editedPersonalInfo.email,
          updatedAt: new Date(),
        });
        console.log('Personal info saved to Firebase');
      } else {
        console.warn('No authenticated user found, saving to local storage only');
      }
      
      // Update local state
      setSettings({
        ...settings,
        personalInfo: editedPersonalInfo
      });
      setHasUnsavedChanges(false);
      Alert.alert('Success', 'Personal information saved successfully');
    } catch (error) {
      console.error('Error saving personal info:', error);
      Alert.alert('Error', 'Failed to save personal information. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrivacyChange = async (field: keyof UserSettings['privacy'], value: boolean) => {
    if (!settings) return;
    
    try {
      await SettingsService.updatePrivacySettings({ [field]: value });
      setSettings({
        ...settings,
        privacy: { ...settings.privacy, [field]: value }
      });
    } catch (error) {
      console.error('Error updating privacy settings:', error);
    }
  };

  const handleNotificationChange = async (field: keyof UserSettings['notifications'], value: boolean) => {
    if (!settings) return;
    
    try {
      await SettingsService.updateNotificationSettings({ [field]: value });
      setSettings({
        ...settings,
        notifications: { ...settings.notifications, [field]: value }
      });

      // If notifications are being disabled, cancel all scheduled notifications
      if (field === 'enabled' && !value) {
        await NotificationService.cancelAllNotifications();
        Alert.alert('Notifications Disabled', 'All reminder notifications have been canceled.');
      } 
      // If notifications are being enabled, request permissions and reschedule
      else if (field === 'enabled' && value) {
        const hasPermission = await NotificationService.requestPermissions();
        if (hasPermission) {
          // Reschedule all pending reminders
          const reminders = await StorageService.loadReminders();
          const pendingReminders = reminders.filter(r => r.status === 'pending');
          
          for (const reminder of pendingReminders) {
            try {
              await NotificationService.scheduleReminderNotification(reminder);
            } catch (error) {
              console.error(`Error rescheduling notification for reminder ${reminder.id}:`, error);
            }
          }
          Alert.alert('Notifications Enabled', 'Reminder notifications have been enabled.');
        } else {
          // If permission denied, revert the toggle
          await SettingsService.updateNotificationSettings({ enabled: false });
          setSettings({
            ...settings,
            notifications: { ...settings.notifications, enabled: false }
          });
          Alert.alert('Permission Denied', 'Notification permissions are required to enable notifications.');
        }
      }
    } catch (error) {
      console.error('Error updating notification settings:', error);
      Alert.alert('Error', 'Failed to update notification settings');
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

  const renderToggle = (value: boolean, onValueChange: (value: boolean) => void) => (
    <TouchableOpacity
      style={[styles.toggle, value && styles.toggleActive]}
      onPress={() => onValueChange(!value)}
    >
      <View style={[styles.toggleThumb, value && styles.toggleThumbActive]} />
    </TouchableOpacity>
  );

  const renderInput = (
    value: string,
    placeholder: string,
    onChangeText: (text: string) => void,
    keyboardType: 'default' | 'email-address' | 'phone-pad' = 'default'
  ) => (
    <TextInput
      style={styles.input}
      value={value}
      placeholder={placeholder}
      placeholderTextColor={Colors.textLight}
      onChangeText={onChangeText}
      keyboardType={keyboardType}
    />
  );

  if (isLoading || !settings) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading settings...</Text>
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
          <Text style={styles.title}>Profile & Settings</Text>
        </View>

        {/* Settings Sections */}
        <View style={styles.settingsContainer}>
          {/* Personal Information */}
          <SettingsDropdown title="Personal Information" icon="person-outline">
            <View style={styles.sectionContent}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>First Name</Text>
                {renderInput(
                  editedPersonalInfo?.firstName || settings.personalInfo.firstName,
                  'Enter your first name',
                  (text) => handlePersonalInfoChange('firstName', text)
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Last Name</Text>
                {renderInput(
                  editedPersonalInfo?.lastName || settings.personalInfo.lastName,
                  'Enter your last name',
                  (text) => handlePersonalInfoChange('lastName', text)
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                {renderInput(
                  editedPersonalInfo?.phoneNumber || settings.personalInfo.phoneNumber,
                  'Enter your phone number',
                  (text) => handlePersonalInfoChange('phoneNumber', text),
                  'phone-pad'
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                {renderInput(
                  editedPersonalInfo?.email || settings.personalInfo.email,
                  'Enter your email',
                  (text) => handlePersonalInfoChange('email', text),
                  'email-address'
                )}
              </View>
              
              {hasUnsavedChanges && (
                <TouchableOpacity
                  style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                  onPress={handleSavePersonalInfo}
                  activeOpacity={0.8}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color={Colors.white} />
                  ) : (
                    <Ionicons name="checkmark-circle" size={20} color={Colors.white} />
                  )}
                  <Text style={styles.saveButtonText}>
                    {isSaving ? 'Saving...' : 'Save Changes'}
                  </Text>
                </TouchableOpacity>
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

          {/* Notifications */}
          <SettingsDropdown title="Notifications" icon="notifications-outline">
            <View style={styles.sectionContent}>
              <View style={styles.toggleItem}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleLabel}>Enable Notifications</Text>
                  <Text style={styles.toggleDescription}>
                    Receive reminders and daily summaries
                  </Text>
                </View>
                {renderToggle(
                  settings.notifications.enabled,
                  (value) => handleNotificationChange('enabled', value)
                )}
              </View>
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
});

export default ProfileScreen;
