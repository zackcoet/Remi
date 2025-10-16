import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { useApp } from '../context/AppContext';
import { StorageService } from '../services/storageService';

const SettingsScreen = () => {
  const { syncEnabled, setSyncEnabled } = useApp();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);

  const handleSyncToggle = async (value: boolean) => {
    if (!value) {
      Alert.alert(
        'Disable Sync',
        'Disabling sync will keep your notes only on this device. Are you sure?',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Disable', onPress: async () => await setSyncEnabled(false) }
        ]
      );
    } else {
      await setSyncEnabled(value);
    }
  };

  const handleOfflineModeToggle = (value: boolean) => {
    if (value) {
      Alert.alert(
        'Offline Mode',
        'Offline mode prioritizes local storage and privacy. Your notes will be stored locally and synced when you choose to enable sync.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Enable', onPress: () => setOfflineMode(true) }
        ]
      );
    } else {
      setOfflineMode(value);
    }
  };

  const handleExportData = async () => {
    Alert.alert(
      'Export Data',
      'This will export all your notes as a JSON file. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Export', onPress: async () => {
          try {
            const data = await StorageService.exportData();
            // TODO: Implement file sharing
            console.log('Exported data:', data);
            Alert.alert('Success', 'Data exported successfully!');
          } catch (error) {
            Alert.alert('Error', 'Failed to export data. Please try again.');
          }
        }}
      ]
    );
  };

  const handleDeleteAllData = () => {
    Alert.alert(
      'Delete All Data',
      'This will permanently delete all your notes. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete All', 
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Confirm Deletion',
              'Are you absolutely sure? This will delete all your notes permanently.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Delete Forever', style: 'destructive', onPress: async () => {
                  try {
                    await StorageService.clearAllData();
                    Alert.alert('Success', 'All data deleted successfully!');
                  } catch (error) {
                    Alert.alert('Error', 'Failed to delete data. Please try again.');
                  }
                }}
              ]
            );
          }
        }
      ]
    );
  };

  const SettingItem = ({ 
    icon, 
    title, 
    subtitle, 
    onPress, 
    rightElement,
    isDestructive = false 
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
    isDestructive?: boolean;
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <View style={[styles.iconContainer, isDestructive && styles.destructiveIcon]}>
          <Ionicons 
            name={icon} 
            size={20} 
            color={isDestructive ? Colors.error : Colors.primary} 
          />
        </View>
        <View style={styles.settingText}>
          <Text style={[styles.settingTitle, isDestructive && styles.destructiveText]}>
            {title}
          </Text>
          {subtitle && (
            <Text style={styles.settingSubtitle}>{subtitle}</Text>
          )}
        </View>
      </View>
      {rightElement || (onPress && (
        <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
      ))}
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Privacy & Sync Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy & Sync</Text>
        
        <SettingItem
          icon="cloud-outline"
          title="Cloud Sync"
          subtitle={syncEnabled ? "Your notes are synced across devices" : "Notes stored locally only"}
          rightElement={
            <Switch
              value={syncEnabled}
              onValueChange={handleSyncToggle}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={syncEnabled ? Colors.primary : Colors.textLight}
            />
          }
        />

        <SettingItem
          icon="shield-outline"
          title="Offline Mode"
          subtitle="Prioritize local storage and privacy"
          rightElement={
            <Switch
              value={offlineMode}
              onValueChange={handleOfflineModeToggle}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={offlineMode ? Colors.primary : Colors.textLight}
            />
          }
        />
      </View>

      {/* Notifications Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Notifications</Text>
        
        <SettingItem
          icon="notifications-outline"
          title="Smart Reminders"
          subtitle="Get gentle nudges for your reminders"
          rightElement={
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: Colors.border, true: Colors.primaryLight }}
              thumbColor={notificationsEnabled ? Colors.primary : Colors.textLight}
            />
          }
        />
      </View>

      {/* Data Management Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Data Management</Text>
        
        <SettingItem
          icon="download-outline"
          title="Export Data"
          subtitle="Download all your notes as a file"
          onPress={handleExportData}
        />

        <SettingItem
          icon="trash-outline"
          title="Delete All Data"
          subtitle="Permanently remove all notes"
          onPress={handleDeleteAllData}
          isDestructive
        />
      </View>

      {/* About Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        
        <SettingItem
          icon="information-circle-outline"
          title="App Version"
          subtitle="1.0.0"
        />

        <SettingItem
          icon="heart-outline"
          title="Made with ❤️"
          subtitle="A minimalist memory app"
        />
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Remi - Recall your best ideas
        </Text>
        <Text style={styles.footerSubtext}>
          Privacy-first • Offline-capable • AI-powered
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  section: {
    marginTop: Spacing.lg,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.md,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    marginBottom: Spacing.xs,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.tagBackground,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  destructiveIcon: {
    backgroundColor: Colors.error + '20',
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
  destructiveText: {
    color: Colors.error,
  },
  settingSubtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.lg,
  },
  footerText: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  footerSubtext: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});

export default SettingsScreen;
