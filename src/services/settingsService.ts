import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = 'remi_user_settings';

export interface UserSettings {
  personalInfo: {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
  };
  privacy: {
    privacyMode: boolean;
  };
  notifications: {
    enabled: boolean;
    dailyBrief: {
      enabled: boolean;
      time: string; // HH:mm format, e.g., "09:00"
    };
  };
  dataSync: {
    syncSource: 'local' | 'firebase' | 'google';
    remindersSync: boolean;
  };
}

const defaultSettings: UserSettings = {
  personalInfo: {
    firstName: '',
    lastName: '',
    phoneNumber: '',
    email: '',
  },
  privacy: {
    privacyMode: false,
  },
  notifications: {
    enabled: true,
    dailyBrief: {
      enabled: true,
      time: '09:00', // Default 9:00 AM
    },
  },
  dataSync: {
    syncSource: 'local',
    remindersSync: true,
  },
};

export class SettingsService {
  static async loadSettings(): Promise<UserSettings> {
    try {
      const settingsJson = await AsyncStorage.getItem(SETTINGS_KEY);
      if (!settingsJson) {
        return defaultSettings;
      }
      
      const settings = JSON.parse(settingsJson);
      return { ...defaultSettings, ...settings };
    } catch (error) {
      console.error('Error loading settings:', error);
      return defaultSettings;
    }
  }

  static async saveSettings(settings: UserSettings): Promise<void> {
    try {
      const settingsJson = JSON.stringify(settings);
      await AsyncStorage.setItem(SETTINGS_KEY, settingsJson);
    } catch (error) {
      console.error('Error saving settings:', error);
      throw new Error('Failed to save settings');
    }
  }

  static async updatePersonalInfo(personalInfo: Partial<UserSettings['personalInfo']>): Promise<void> {
    try {
      const settings = await this.loadSettings();
      settings.personalInfo = { ...settings.personalInfo, ...personalInfo };
      await this.saveSettings(settings);
    } catch (error) {
      console.error('Error updating personal info:', error);
      throw error;
    }
  }

  static async updatePrivacySettings(privacy: Partial<UserSettings['privacy']>): Promise<void> {
    try {
      const settings = await this.loadSettings();
      settings.privacy = { ...settings.privacy, ...privacy };
      await this.saveSettings(settings);
    } catch (error) {
      console.error('Error updating privacy settings:', error);
      throw error;
    }
  }

  static async updateNotificationSettings(notifications: Partial<UserSettings['notifications']>): Promise<void> {
    try {
      const settings = await this.loadSettings();
      settings.notifications = { ...settings.notifications, ...notifications };
      await this.saveSettings(settings);
    } catch (error) {
      console.error('Error updating notification settings:', error);
      throw error;
    }
  }

  static async updateDataSyncSettings(dataSync: Partial<UserSettings['dataSync']>): Promise<void> {
    try {
      const settings = await this.loadSettings();
      settings.dataSync = { ...settings.dataSync, ...dataSync };
      await this.saveSettings(settings);
    } catch (error) {
      console.error('Error updating data sync settings:', error);
      throw error;
    }
  }
}
