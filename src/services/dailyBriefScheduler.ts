/**
 * Daily Brief Scheduler
 * Manages scheduling and rescheduling of Daily Brief notifications
 */

import { NotificationService } from './notificationService';
import { SettingsService } from './settingsService';
import { generateDailyBriefNotification } from './dailyBriefService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const LAST_BRIEF_DATE_KEY = 'remi_last_daily_brief_date';
const LAST_BRIEF_CONTENT_KEY = 'remi_last_daily_brief_content';

/**
 * Initialize Daily Brief scheduling
 * Called on app launch to ensure Daily Brief is scheduled with fresh content
 */
export async function initializeDailyBrief(): Promise<void> {
  try {
    const settings = await SettingsService.loadSettings();
    
    // Check if Daily Brief is enabled
    if (!settings.notifications.dailyBrief.enabled) {
      console.log('📅 Daily Brief is disabled');
      await NotificationService.cancelDailyBrief();
      return;
    }

    // Check if we already sent a brief today
    const lastBriefDate = await AsyncStorage.getItem(LAST_BRIEF_DATE_KEY);
    const today = new Date().toDateString();
    
    // Generate fresh content for today
    const brief = await generateDailyBriefNotification(new Date());
    
    // Check if content changed (to avoid repeating same message)
    const lastBriefContent = await AsyncStorage.getItem(LAST_BRIEF_CONTENT_KEY);
    
    if (lastBriefDate === today && lastBriefContent === brief.text) {
      console.log('📅 Daily Brief already sent today with same content');
      // Still ensure it's scheduled for tomorrow
      await rescheduleDailyBriefForTomorrow(settings.notifications.dailyBrief.time);
      return;
    }

    if (brief.shouldSend) {
      // Schedule for the configured time today (if time hasn't passed) or tomorrow
      await scheduleDailyBriefForTime(settings.notifications.dailyBrief.time, brief.text);
      
      // Store today's content
      await AsyncStorage.setItem(LAST_BRIEF_CONTENT_KEY, brief.text);
    } else {
      // No content today, but still schedule for tomorrow
      console.log('📅 No Daily Brief content today, scheduling for tomorrow');
      await rescheduleDailyBriefForTomorrow(settings.notifications.dailyBrief.time);
    }
  } catch (error) {
    console.error('❌ Error initializing Daily Brief:', error);
  }
}

/**
 * Schedule Daily Brief for a specific time
 */
async function scheduleDailyBriefForTime(time: string, content: string): Promise<void> {
  try {
    const [hours, minutes] = time.split(':').map(Number);
    const now = new Date();
    const scheduledTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);
    
    // If time has already passed today, schedule for tomorrow
    if (scheduledTime < now) {
      scheduledTime.setDate(scheduledTime.getDate() + 1);
    }
    
    // Cancel any existing Daily Brief notifications
    await NotificationService.cancelDailyBrief();
    
    // Schedule the notification (non-repeating, we'll reschedule each day)
    await NotificationService.scheduleDailyBrief(time, content);
    
    console.log('✅ Daily Brief scheduled for', time, 'with content:', content.substring(0, 50) + '...');
  } catch (error) {
    console.error('❌ Error scheduling Daily Brief:', error);
  }
}

/**
 * Reschedule Daily Brief for tomorrow
 */
async function rescheduleDailyBriefForTomorrow(time: string): Promise<void> {
  try {
    const [hours, minutes] = time.split(':').map(Number);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(hours, minutes, 0, 0);
    
    // Generate content for tomorrow
    const brief = await generateDailyBriefNotification(tomorrow);
    
    if (brief.shouldSend) {
      await NotificationService.scheduleDailyBrief(time, brief.text);
    } else {
      // Schedule with placeholder, will be regenerated tomorrow
      await NotificationService.scheduleDailyBrief(time, 'Daily Brief');
    }
  } catch (error) {
    console.error('❌ Error rescheduling Daily Brief:', error);
  }
}

/**
 * Update Daily Brief settings and reschedule
 */
export async function updateDailyBriefSettings(
  enabled: boolean,
  time: string
): Promise<void> {
  try {
    // Update settings
    await SettingsService.updateNotificationSettings({
      dailyBrief: {
        enabled,
        time,
      },
    });

    if (enabled) {
      // Reschedule with new settings
      await initializeDailyBrief();
    } else {
      // Cancel all Daily Brief notifications
      await NotificationService.cancelDailyBrief();
    }
  } catch (error) {
    console.error('❌ Error updating Daily Brief settings:', error);
    throw error;
  }
}

/**
 * Mark Daily Brief as sent for today
 * Called when notification is actually sent
 */
export async function markDailyBriefSent(): Promise<void> {
  try {
    const today = new Date().toDateString();
    await AsyncStorage.setItem(LAST_BRIEF_DATE_KEY, today);
    
    // Reschedule for tomorrow
    const settings = await SettingsService.loadSettings();
    if (settings.notifications.dailyBrief.enabled) {
      await rescheduleDailyBriefForTomorrow(settings.notifications.dailyBrief.time);
    }
  } catch (error) {
    console.error('❌ Error marking Daily Brief as sent:', error);
  }
}

