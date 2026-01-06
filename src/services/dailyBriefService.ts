/**
 * Daily Brief Service
 * Generates calm, helpful daily notification content
 */

import { fetchAllCategoryReminders, ReminderListItem } from './reminderStorage';
import { ContactsService } from './contactsService';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

interface DailyBriefContent {
  text: string;
  shouldSend: boolean; // Only send if there's meaningful content
}

/**
 * Get most important reminder for a specific date
 */
async function getTodayReminder(targetDate: Date = new Date()): Promise<ReminderListItem | null> {
  try {
    const reminders = await fetchAllCategoryReminders();
    const now = new Date();
    const dateStart = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const dateEnd = new Date(dateStart);
    dateEnd.setHours(23, 59, 59, 999);

    // Filter for today's pending reminders
    const todayReminders = reminders
      .filter(r => {
        if (r.status !== 'pending' && r.status) return false;
        if (!r.datetime) return false;
        
        // Skip background/imported reminders unless within 48 hours
        const isImported = r.source === 'calendar_import' || r.source === 'gmail_import';
        if (isImported) {
          const hoursUntil = (r.datetime.getTime() - now.getTime()) / (1000 * 60 * 60);
          if (hoursUntil > 48) return false;
        }
        
        return r.datetime >= dateStart && r.datetime <= dateEnd;
      })
      .sort((a, b) => {
        // Prioritize by datetime (soonest first)
        if (!a.datetime || !b.datetime) return 0;
        return a.datetime.getTime() - b.datetime.getTime();
      });

    if (todayReminders.length === 0) {
      return null;
    }

    // Return the first (most urgent) reminder
    return todayReminders[0];
  } catch (error) {
    console.error('❌ Error getting today reminder:', error);
    return null;
  }
}

/**
 * Get upcoming birthdays (next 3-7 days) from a target date
 */
async function getUpcomingBirthday(targetDate: Date = new Date()): Promise<{ name: string; daysUntil: number } | null> {
  try {
    const contacts = await ContactsService.getContacts();
    const now = targetDate;
    const currentYear = now.getFullYear();
    
    // Find birthdays in the next 3-7 days
    const upcomingBirthdays: Array<{ name: string; daysUntil: number }> = [];

    for (const contact of contacts) {
      if (!contact.birthday) continue;

      try {
        // Parse birthday (YYYY-MM-DD format)
        const birthdayDate = new Date(contact.birthday + 'T00:00:00');
        if (isNaN(birthdayDate.getTime())) continue;

        // Create this year's birthday
        const thisYearBirthday = new Date(currentYear, birthdayDate.getMonth(), birthdayDate.getDate());
        
        // If birthday already passed this year, check next year
        if (thisYearBirthday < now) {
          thisYearBirthday.setFullYear(currentYear + 1);
        }

        const daysUntil = Math.ceil((thisYearBirthday.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        if (daysUntil >= 3 && daysUntil <= 7) {
          upcomingBirthdays.push({
            name: contact.name,
            daysUntil,
          });
        }
      } catch (error) {
        console.warn('⚠️ Error parsing birthday for contact:', contact.name, error);
        continue;
      }
    }

    // Return the soonest birthday (max 1)
    if (upcomingBirthdays.length > 0) {
      upcomingBirthdays.sort((a, b) => a.daysUntil - b.daysUntil);
      return upcomingBirthdays[0];
    }

    return null;
  } catch (error) {
    console.error('❌ Error getting upcoming birthdays:', error);
    return null;
  }
}

/**
 * Generate Daily Brief notification content
 */
export async function generateDailyBriefNotification(date: Date = new Date()): Promise<DailyBriefContent> {
  try {
    const parts: string[] = [];

    // 1. Get today's most important reminder
    const todayReminder = await getTodayReminder(date);
    if (todayReminder) {
      const reminderTime = todayReminder.datetime 
        ? todayReminder.datetime.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit',
            hour12: true 
          })
        : '';
      
      if (reminderTime) {
        parts.push(`Today at ${reminderTime}: ${todayReminder.reminder}`);
      } else {
        parts.push(`Today: ${todayReminder.reminder}`);
      }
    }

    // 2. Get upcoming birthday
    const upcomingBirthday = await getUpcomingBirthday(date);
    if (upcomingBirthday) {
      const daysText = upcomingBirthday.daysUntil === 1 ? 'tomorrow' : `in ${upcomingBirthday.daysUntil} days`;
      parts.push(`${upcomingBirthday.name}'s birthday is ${daysText}.`);
    }

    // 3. If nothing relevant, don't send
    if (parts.length === 0) {
      return {
        text: '',
        shouldSend: false,
      };
    }

    // Combine parts into a calm, concise message
    const briefText = parts.join(' ');

    return {
      text: briefText,
      shouldSend: true,
    };
  } catch (error) {
    console.error('❌ Error generating daily brief:', error);
    return {
      text: '',
      shouldSend: false,
    };
  }
}

