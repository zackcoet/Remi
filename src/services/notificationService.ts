import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { Reminder } from '../types';

// Configure how notifications are handled when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export class NotificationService {
  /**
   * Request notification permissions
   */
  static async requestPermissions(): Promise<boolean> {
    try {
      if (!Device.isDevice) {
        console.warn('Must use physical device for Push Notifications');
        return false;
      }

      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.warn('Failed to get push token for push notification!');
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error requesting notification permissions:', error);
      return false;
    }
  }

  /**
   * Get Expo Push Token for remote notifications
   */
  static async getExpoPushToken(): Promise<string | null> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return null;
      }

      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || 'remi-1dc53',
      });

      return tokenData.data;
    } catch (error) {
      console.error('Error getting Expo push token:', error);
      return null;
    }
  }

  /**
   * Check if notifications are enabled in settings
   */
  static async areNotificationsEnabled(): Promise<boolean> {
    // Notifications are always enabled (no settings service dependency)
    return true;
  }

  /**
   * Schedule a local notification for a reminder
   */
  static async scheduleReminderNotification(reminder: Reminder): Promise<string | null> {
    try {
      // Check if notifications are enabled in settings
      const notificationsEnabled = await this.areNotificationsEnabled();
      if (!notificationsEnabled) {
        console.log('Notifications are disabled in settings');
        return null;
      }

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.warn('Notification permissions not granted');
        return null;
      }

      // Parse reminder date and time
      // reminder.date is in format "YYYY-MM-DD" and reminder.time is "HH:mm"
      const [year, month, day] = reminder.date.split('-').map(Number);
      const [hours, minutes] = reminder.time.split(':').map(Number);
      
      const reminderDate = new Date(year, month - 1, day, hours, minutes, 0);
      const now = new Date();

      // Don't schedule notifications for past dates
      if (reminderDate < now) {
        console.warn('Cannot schedule notification for past date');
        return null;
      }

      // Schedule main notification
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Reminder',
          body: reminder.title,
          data: {
            reminderId: reminder.id,
            type: 'reminder',
          },
          sound: true,
          priority: Notifications.AndroidNotificationPriority.HIGH,
        },
        trigger: {
          date: reminderDate,
        },
      });

      // Schedule early reminder if enabled
      if (reminder.earlyReminder && reminder.earlyReminderMinutes > 0) {
        const earlyReminderDate = new Date(reminderDate);
        earlyReminderDate.setMinutes(
          earlyReminderDate.getMinutes() - reminder.earlyReminderMinutes
        );

        // Only schedule if early reminder is in the future
        if (earlyReminderDate > now) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Reminder (Early)',
              body: `${reminder.title} - in ${reminder.earlyReminderMinutes} minutes`,
              data: {
                reminderId: reminder.id,
                type: 'reminder',
                isEarlyReminder: true,
              },
              sound: true,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: {
              date: earlyReminderDate,
            },
          });
        }
      }

      // Handle repeat reminders
      if (reminder.repeat !== 'none') {
        const repeatInterval = this.getRepeatInterval(reminder.repeat);
        if (repeatInterval) {
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Reminder',
              body: reminder.title,
              data: {
                reminderId: reminder.id,
                type: 'reminder',
                isRepeat: true,
              },
              sound: true,
              priority: Notifications.AndroidNotificationPriority.HIGH,
            },
            trigger: {
              repeats: true,
              ...repeatInterval,
            },
          });
        }
      }

      return notificationId;
    } catch (error) {
      console.error('Error scheduling notification:', error);
      return null;
    }
  }

  /**
   * Cancel a scheduled notification
   */
  static async cancelNotification(notificationId: string): Promise<void> {
    try {
      await Notifications.cancelScheduledNotificationAsync(notificationId);
    } catch (error) {
      console.error('Error canceling notification:', error);
    }
  }

  /**
   * Cancel all notifications for a reminder
   */
  static async cancelReminderNotifications(reminderId: string): Promise<void> {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      
      for (const notification of scheduledNotifications) {
        if (notification.content.data?.reminderId === reminderId) {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        }
      }
    } catch (error) {
      console.error('Error canceling reminder notifications:', error);
    }
  }

  /**
   * Cancel all scheduled notifications
   */
  static async cancelAllNotifications(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error canceling all notifications:', error);
    }
  }

  /**
   * Get all scheduled notifications
   */
  static async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('Error getting scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Get repeat interval for reminder repeat type
   */
  private static getRepeatInterval(
    repeat: 'daily' | 'weekly' | 'monthly'
  ): { seconds?: number; minutes?: number; hours?: number; days?: number } | null {
    switch (repeat) {
      case 'daily':
        return { days: 1 };
      case 'weekly':
        return { days: 7 };
      case 'monthly':
        return { days: 30 };
      default:
        return null;
    }
  }

  /**
   * Set up notification listeners
   */
  static setupNotificationListeners(
    onNotificationReceived?: (notification: Notifications.Notification) => void,
    onNotificationTapped?: (response: Notifications.NotificationResponse) => void
  ): {
    removeReceivedListener: () => void;
    removeResponseListener: () => void;
  } {
    // Listener for notifications received while app is foregrounded
    const receivedSubscription = Notifications.addNotificationReceivedListener(
      (notification) => {
        console.log('Notification received:', notification);
        onNotificationReceived?.(notification);
      }
    );

    // Listener for when user taps on notification
    const responseSubscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        console.log('Notification tapped:', response);
        onNotificationTapped?.(response);
      }
    );

    return {
      removeReceivedListener: () => receivedSubscription.remove(),
      removeResponseListener: () => responseSubscription.remove(),
    };
  }

  /**
   * Get badge count
   */
  static async getBadgeCount(): Promise<number> {
    try {
      return await Notifications.getBadgeCountAsync();
    } catch (error) {
      console.error('Error getting badge count:', error);
      return 0;
    }
  }

  /**
   * Set badge count
   */
  static async setBadgeCount(count: number): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(count);
    } catch (error) {
      console.error('Error setting badge count:', error);
    }
  }

  /**
   * Clear badge count
   */
  static async clearBadge(): Promise<void> {
    try {
      await Notifications.setBadgeCountAsync(0);
    } catch (error) {
      console.error('Error clearing badge:', error);
    }
  }

  /**
   * Schedule Daily Brief notification
   * @param time - Time in HH:mm format (e.g., "09:00")
   * @param content - The notification content text
   */
  static async scheduleDailyBrief(time: string, content: string): Promise<string | null> {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        console.warn('Notification permissions not granted for Daily Brief');
        return null;
      }

      // Parse time (HH:mm format)
      const [hours, minutes] = time.split(':').map(Number);
      
      // Cancel any existing Daily Brief notifications first
      await this.cancelDailyBrief();

      // Schedule for today at the specified time
      const now = new Date();
      const scheduledTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);
      
      // If time has already passed today, schedule for tomorrow
      if (scheduledTime < now) {
        scheduledTime.setDate(scheduledTime.getDate() + 1);
      }

      // Schedule the notification (non-repeating - we reschedule each day with fresh content)
      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Remi',
          body: content,
          data: {
            type: 'daily_brief',
          },
          sound: false, // No sound for calm notification
          priority: Notifications.AndroidNotificationPriority.DEFAULT,
        },
        trigger: {
          date: scheduledTime,
        },
      });

      console.log('✅ Daily Brief scheduled for', scheduledTime.toLocaleString());
      return notificationId;
    } catch (error) {
      console.error('❌ Error scheduling Daily Brief:', error);
      return null;
    }
  }

  /**
   * Cancel all Daily Brief notifications
   */
  static async cancelDailyBrief(): Promise<void> {
    try {
      const scheduledNotifications = await Notifications.getAllScheduledNotificationsAsync();
      
      for (const notification of scheduledNotifications) {
        if (notification.content.data?.type === 'daily_brief') {
          await Notifications.cancelScheduledNotificationAsync(notification.identifier);
        }
      }
      
      console.log('✅ Daily Brief notifications cancelled');
    } catch (error) {
      console.error('❌ Error canceling Daily Brief:', error);
    }
  }

  /**
   * Reschedule Daily Brief with new content (called daily)
   * This ensures content is fresh each day
   */
  static async rescheduleDailyBrief(time: string, content: string): Promise<void> {
    try {
      // Cancel existing
      await this.cancelDailyBrief();
      
      // Schedule new one
      await this.scheduleDailyBrief(time, content);
    } catch (error) {
      console.error('❌ Error rescheduling Daily Brief:', error);
    }
  }
}





