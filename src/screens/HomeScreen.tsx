import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Note, Reminder } from '../types';
import NoteCard from '../components/NoteCard';
import ReminderCard from '../components/ReminderCard';
import DropdownMenu from '../components/DropdownMenu';
import { useApp } from '../context/AppContext';
import { fetchAllCategoryReminders, ReminderListItem } from '../services/reminderStorage';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { NotificationService } from '../services/notificationService';

const HomeScreen = () => {
  const navigation = useNavigation();
  const { notes, isLoading: contextLoading, deleteNote, toggleReminderComplete } = useApp();
  const insets = useSafeAreaInsets();
  const [menuVisible, setMenuVisible] = useState(false);
  const [todayReminders, setTodayReminders] = useState<Reminder[]>([]);
  const [loadingReminders, setLoadingReminders] = useState(true);

  const handleCapturePress = () => {
    // Navigate to set reminder screen
    navigation.navigate('SetReminder' as never);
  };

  const handleNotePress = (note: Note) => {
    // Navigate to EditMemoryScreen with the note data
    navigation.navigate('EditMemory' as never, { 
      note,
      category: note.category || "Uncategorized"
    } as never);
  };

  // Convert ReminderListItem to Reminder format for ReminderCard
  const convertReminderListItem = (item: ReminderListItem): Reminder & { categoryId: string } => {
    const datetime = item.datetime || new Date();
    const dateStr = datetime.toISOString().split('T')[0];
    const timeStr = datetime.toTimeString().slice(0, 5); // HH:mm format
    
    return {
      id: item.id,
      title: item.reminder,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      date: dateStr,
      time: timeStr,
      repeat: 'none',
      earlyReminder: false,
      earlyReminderMinutes: 0,
      status: item.status as 'pending' | 'done',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  };

  // Toggle reminder completion status
  const handleToggleReminderComplete = async (reminderId: string) => {
    try {
      // Find the reminder in today's list
      const reminder = todayReminders.find(r => r.id === reminderId);
      if (!reminder) return;

      const newStatus = reminder.status === 'pending' ? 'done' : 'pending';
      
      // Update in Firestore
      const reminderRef = doc(db, 'categories', reminder.categoryId, 'reminders', reminderId);
      await updateDoc(reminderRef, {
        status: newStatus,
        updatedAt: new Date(),
        ...(newStatus === 'done' ? { completedAt: new Date() } : { completedAt: null }),
      });

      // If marking as completed, cancel notifications
      if (newStatus === 'done') {
        await NotificationService.cancelReminderNotifications(reminderId);
      }

      // Reload today's reminders
      await loadTodayReminders();
    } catch (error) {
      console.error('Error toggling reminder completion:', error);
    }
  };

  // Load reminders from Firestore
  const loadTodayReminders = useCallback(async () => {
    try {
      setLoadingReminders(true);
      const allReminders = await fetchAllCategoryReminders();
      
      // Filter for today's reminders
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const todayEnd = new Date(todayStart);
      todayEnd.setHours(23, 59, 59, 999);
      
      const todayItems = allReminders.filter(item => {
        if (item.status !== 'pending' && item.status) return false;
        if (!item.datetime) return false;
        
        const reminderDate = item.datetime;
        return reminderDate >= todayStart && reminderDate <= todayEnd;
      });
      
      // Sort by datetime (soonest first)
      todayItems.sort((a, b) => {
        if (!a.datetime || !b.datetime) return 0;
        return a.datetime.getTime() - b.datetime.getTime();
      });
      
      // Convert to Reminder format
      const convertedReminders = todayItems.map(convertReminderListItem);
      setTodayReminders(convertedReminders);
    } catch (error) {
      console.error('Error loading today reminders:', error);
      setTodayReminders([]);
    } finally {
      setLoadingReminders(false);
    }
  }, []);

  // Load reminders on mount and when screen gains focus
  useEffect(() => {
    loadTodayReminders();
  }, [loadTodayReminders]);

  useFocusEffect(
    useCallback(() => {
      loadTodayReminders();
    }, [loadTodayReminders])
  );

  const recentNotes = notes.slice(0, 3);
  const isLoading = contextLoading || loadingReminders;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Hamburger Menu Button */}
      <TouchableOpacity 
        style={[styles.menuButton, { top: 10 + insets.top }]}
        onPress={() => setMenuVisible(true)}
        activeOpacity={0.7}
      >
        <Ionicons name="menu" size={28} color={Colors.textPrimary} />
      </TouchableOpacity>

      {/* Dropdown Menu */}
      <DropdownMenu visible={menuVisible} onClose={() => setMenuVisible(false)} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Remi</Text>
        <Text style={styles.subtitle}>What's on your mind?</Text>
        <Image 
          source={require('../../assets/Homescreen_logo.png')} 
          style={styles.headerLogo}
          resizeMode="contain"
        />
      </View>

      {/* Pinned Notes */}
      <View style={styles.pinnedSection}>
        <Text style={styles.sectionTitle}>Pinned</Text>
        {notes.filter(note => note.pinned).length > 0 ? (
          notes.filter(note => note.pinned).map((note) => (
            <NoteCard 
              key={note.id} 
              note={note} 
              onPress={handleNotePress}
              onDelete={deleteNote} 
              isPinned={true} 
            />
          ))
        ) : (
          <View style={styles.emptyPinned}>
            <Text style={styles.emptyPinnedText}>No pinned memories yet</Text>
          </View>
        )}
      </View>

      {/* Due Today Reminders */}
      <View style={styles.recentSection}>
        <Text style={styles.sectionTitle}>Due Today</Text>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading your reminders...</Text>
          </View>
        ) : todayReminders.length > 0 ? (
          todayReminders.map((reminder) => (
            <ReminderCard 
              key={reminder.id} 
              reminder={reminder} 
              onToggleComplete={handleToggleReminderComplete}
            />
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="checkmark-circle-outline" size={48} color={Colors.textLight} />
            <Text style={styles.emptyStateText}>You're all caught up</Text>
            <Text style={styles.emptyStateSubtext}>
              No reminders due today
            </Text>
          </View>
        )}
      </View>
      </ScrollView>

      {/* Fixed Button Container - positioned above tab bar */}
      <View style={[styles.fixedButtonContainer, { bottom: 70 + insets.bottom }]}>
        <View style={styles.buttonsStack}>
          {/* Floating Mic Button */}
          <TouchableOpacity
            style={styles.micButton}
            onPress={handleCapturePress}
            activeOpacity={0.8}
          >
            <Ionicons name="mic-outline" size={28} color={Colors.white} />
          </TouchableOpacity>
          
          {/* Set New Reminder Pill Button */}
          <TouchableOpacity
            style={styles.reminderButton}
            onPress={() => navigation.navigate('NewReminder' as never)}
            activeOpacity={0.8}
          >
            <Text style={styles.reminderText}>What can Remi assist with</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  menuButton: {
    position: 'absolute',
    left: 20,
    zIndex: 1000,
    padding: Spacing.xs,
    backgroundColor: Colors.white,
    borderRadius: 20,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scrollContent: {
    paddingBottom: 180, // Add padding at bottom to prevent content from being hidden behind buttons
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    alignItems: 'center',
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    fontWeight: '700',
  },
  subtitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  headerLogo: {
    width: 180,
    height: 180,
  },
  fixedButtonContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
  buttonsStack: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    marginBottom: Spacing.md,
  },
  reminderButton: {
    backgroundColor: '#000',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 50,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    minWidth: 200,
  },
  reminderText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
  },
  pinnedSection: {
    paddingHorizontal: 24,
    marginBottom: Spacing.lg,
  },
  recentSection: {
    paddingHorizontal: 24,
    paddingBottom: Spacing.xl,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    marginBottom: Spacing.md,
    fontWeight: '600',
  },
  emptyPinned: {
    backgroundColor: Colors.white,
    padding: Spacing.lg,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  emptyPinnedText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyStateText: {
    ...Typography.h3,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  emptyStateSubtext: {
    ...Typography.body,
    color: Colors.textLight,
    textAlign: 'center',
    paddingHorizontal: Spacing.lg,
  },
});

export default HomeScreen;
