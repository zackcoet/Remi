import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import SettingsDropdown from '../components/SettingsDropdown';
import { SettingsService, UserSettings } from '../services/settingsService';

const ProfileScreen = () => {
  const navigation = useNavigation();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const userSettings = await SettingsService.loadSettings();
      setSettings(userSettings);
    } catch (error) {
      console.error('Error loading settings:', error);
      Alert.alert('Error', 'Failed to load settings');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePersonalInfoChange = async (field: keyof UserSettings['personalInfo'], value: string) => {
    if (!settings) return;
    
    try {
      await SettingsService.updatePersonalInfo({ [field]: value });
      setSettings({
        ...settings,
        personalInfo: { ...settings.personalInfo, [field]: value }
      });
    } catch (error) {
      console.error('Error updating personal info:', error);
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
    } catch (error) {
      console.error('Error updating notification settings:', error);
    }
  };

  const handleDataSyncChange = async (field: keyof UserSettings['dataSync'], value: any) => {
    if (!settings) return;
    
    try {
      await SettingsService.updateDataSyncSettings({ [field]: value });
      setSettings({
        ...settings,
        dataSync: { ...settings.dataSync, [field]: value }
      });
    } catch (error) {
      console.error('Error updating data sync settings:', error);
    }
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
                  settings.personalInfo.firstName,
                  'Enter your first name',
                  (text) => handlePersonalInfoChange('firstName', text)
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Last Name</Text>
                {renderInput(
                  settings.personalInfo.lastName,
                  'Enter your last name',
                  (text) => handlePersonalInfoChange('lastName', text)
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                {renderInput(
                  settings.personalInfo.phoneNumber,
                  'Enter your phone number',
                  (text) => handlePersonalInfoChange('phoneNumber', text),
                  'phone-pad'
                )}
              </View>
              
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Email</Text>
                {renderInput(
                  settings.personalInfo.email,
                  'Enter your email',
                  (text) => handlePersonalInfoChange('email', text),
                  'email-address'
                )}
              </View>
            </View>
          </SettingsDropdown>

          {/* Privacy & Security */}
          <SettingsDropdown title="Privacy & Security" icon="shield-outline">
            <View style={styles.sectionContent}>
              <TouchableOpacity style={styles.linkItem}>
                <Text style={styles.linkText}>View Privacy Policy</Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
              </TouchableOpacity>
              
              <View style={styles.toggleItem}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleLabel}>Enable Privacy Mode</Text>
                  <Text style={styles.toggleDescription}>
                    Enhanced privacy protection for your data
                  </Text>
                </View>
                {renderToggle(
                  settings.privacy.privacyMode,
                  (value) => handlePrivacyChange('privacyMode', value)
                )}
              </View>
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

          {/* Data & Sync */}
          <SettingsDropdown title="Data & Sync" icon="cloud-outline">
            <View style={styles.sectionContent}>
              <View style={styles.syncItem}>
                <Text style={styles.syncLabel}>Sync From:</Text>
                <View style={styles.syncOptions}>
                  {(['local', 'firebase', 'google'] as const).map((source) => (
                    <TouchableOpacity
                      key={source}
                      style={[
                        styles.syncOption,
                        settings.dataSync.syncSource === source && styles.syncOptionActive
                      ]}
                      onPress={() => handleDataSyncChange('syncSource', source)}
                    >
                      <Text style={[
                        styles.syncOptionText,
                        settings.dataSync.syncSource === source && styles.syncOptionTextActive
                      ]}>
                        {source.charAt(0).toUpperCase() + source.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
              
              <View style={styles.toggleItem}>
                <View style={styles.toggleInfo}>
                  <Text style={styles.toggleLabel}>Reminders</Text>
                  <Text style={styles.toggleDescription}>
                    Sync reminders across devices
                  </Text>
                </View>
                {renderToggle(
                  settings.dataSync.remindersSync,
                  (value) => handleDataSyncChange('remindersSync', value)
                )}
              </View>
            </View>
          </SettingsDropdown>
          
          {/* Temporary Test Button */}
          <TouchableOpacity
            style={styles.testButton}
            onPress={() => navigation.navigate('TestFirebase' as never)}
          >
            <Ionicons name="flame" size={20} color={Colors.white} />
            <Text style={styles.testButtonText}>Test Firebase Connection</Text>
          </TouchableOpacity>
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
    paddingTop: Spacing.sm,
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
  syncItem: {
    marginBottom: Spacing.md,
  },
  syncLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: Spacing.sm,
  },
  syncOptions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  syncOption: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.md,
    backgroundColor: '#F6F6F6',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  syncOptionActive: {
    backgroundColor: Colors.primary,
  },
  syncOptionText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
      syncOptionTextActive: {
        color: Colors.white,
      },
      testButton: {
        backgroundColor: Colors.warning,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: Spacing.md,
        paddingHorizontal: Spacing.lg,
        borderRadius: BorderRadius.lg,
        marginTop: Spacing.lg,
        shadowColor: Colors.shadow,
        shadowOffset: {
          width: 0,
          height: 2,
        },
        shadowOpacity: 0.2,
        shadowRadius: 4,
        elevation: 4,
      },
      testButtonText: {
        ...Typography.body,
        color: Colors.white,
        fontWeight: '600',
        marginLeft: Spacing.sm,
      },
    });

    export default ProfileScreen;
