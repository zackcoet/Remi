import { NotificationService } from '../services/notificationService';
import { Reminder } from '../types';

/**
 * Schedule notification when a reminder is created
 */
export async function scheduleReminderNotification(reminder: Reminder): Promise<void> {
  try {
    if (reminder.status === 'pending') {
      await NotificationService.scheduleReminderNotification(reminder);
    }
  } catch (error) {
    console.error('Error scheduling reminder notification:', error);
  }
}

/**
 * Cancel notification when a reminder is deleted or marked as done
 */
export async function cancelReminderNotification(reminderId: string): Promise<void> {
  try {
    await NotificationService.cancelReminderNotifications(reminderId);
  } catch (error) {
    console.error('Error canceling reminder notification:', error);
  }
}

/**
 * Update notification when a reminder is updated
 */
export async function updateReminderNotification(reminder: Reminder): Promise<void> {
  try {
    // Cancel existing notifications
    await cancelReminderNotification(reminder.id);
    
    // Schedule new notification if reminder is still pending
    if (reminder.status === 'pending') {
      await scheduleReminderNotification(reminder);
    }
  } catch (error) {
    console.error('Error updating reminder notification:', error);
  }
}





