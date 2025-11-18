# Push Notifications Setup Guide

## ✅ What's Been Set Up

1. **Notification Service** (`src/services/notificationService.ts`)
   - Request permissions
   - Get Expo Push Token
   - Schedule local notifications
   - Cancel notifications
   - Handle notification listeners

2. **App Configuration** (`app.json`)
   - iOS notification settings
   - Android notification settings
   - Notification plugin configuration

3. **App.tsx Integration**
   - Notification permission requests
   - Push token retrieval
   - Notification listeners setup

4. **Reminder Helper** (`src/utils/reminderNotificationHelper.ts`)
   - Helper functions to schedule/cancel reminder notifications

## 🔧 Integration Steps

### Step 1: Integrate with AppContext

In `src/context/AppContext.tsx`, update the `addReminder` function:

```typescript
import { scheduleReminderNotification } from '../utils/reminderNotificationHelper';

// In your addReminder function:
const addReminder = async (reminder: Omit<Reminder, 'id' | 'createdAt' | 'updatedAt'>) => {
  // ... existing code to save reminder ...
  
  // After reminder is created, schedule notification
  const createdReminder = {
    ...reminder,
    id: reminderId,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  
  await scheduleReminderNotification(createdReminder);
  
  // ... rest of your code ...
};
```

### Step 2: Update Reminder Actions

In `src/context/AppContext.tsx`, update reminder update/delete functions:

```typescript
import { 
  scheduleReminderNotification, 
  cancelReminderNotification,
  updateReminderNotification 
} from '../utils/reminderNotificationHelper';

// When updating a reminder:
const updateReminder = async (reminder: Reminder) => {
  // ... existing update code ...
  await updateReminderNotification(reminder);
};

// When deleting a reminder:
const deleteReminder = async (reminderId: string) => {
  await cancelReminderNotification(reminderId);
  // ... existing delete code ...
};

// When marking reminder as done:
const toggleReminderComplete = async (reminderId: string) => {
  // ... existing toggle code ...
  const reminder = reminders.find(r => r.id === reminderId);
  if (reminder) {
    if (reminder.status === 'done') {
      await cancelReminderNotification(reminderId);
    } else {
      await scheduleReminderNotification(reminder);
    }
  }
};
```

## 📱 Testing

### Local Notifications
1. Create a reminder with a future date/time
2. The notification will be scheduled automatically
3. You'll receive a notification at the scheduled time

### Push Notifications (Remote)
1. Get your Expo Push Token from the console logs
2. Use Expo's Push Notification Tool: https://expo.dev/notifications
3. Send a test notification to your device

## 🚀 Next Steps

1. **Backend Integration**: Store push tokens in your backend/Firebase
2. **Remote Notifications**: Set up a server to send push notifications
3. **Notification Actions**: Add action buttons to notifications
4. **Badge Count**: Update badge count based on pending reminders

## 📝 Important Notes

- **Permissions**: Users must grant notification permissions
- **Physical Device**: Push notifications only work on physical devices (not simulators)
- **Expo Push Token**: Required for remote push notifications
- **Local Notifications**: Work on both simulator and physical devices

## 🔍 Troubleshooting

### Notifications not showing?
1. Check if permissions are granted: `NotificationService.requestPermissions()`
2. Verify the reminder date/time is in the future
3. Check console logs for errors

### Push token not working?
1. Ensure you're on a physical device
2. Check that `EXPO_PUBLIC_FIREBASE_PROJECT_ID` is set correctly
3. Verify app.json has correct notification configuration

### iOS specific issues?
1. Ensure you have proper iOS bundle identifier
2. Check that UIBackgroundModes includes "remote-notification"
3. Test on a physical iOS device

### Android specific issues?
1. Verify Android package name is set
2. Check notification permissions in AndroidManifest.xml
3. Ensure notification channel is created (handled automatically by Expo)





