import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Note, Reminder } from '../types';
import NoteCard from '../components/NoteCard';
import ReminderCard from '../components/ReminderCard';
import { useApp } from '../context/AppContext';

const HomeScreen = () => {
  const navigation = useNavigation();
  const { notes, reminders, isLoading, deleteNote, toggleReminderComplete } = useApp();
  const [captureAnimation] = useState(new Animated.Value(1));
  const insets = useSafeAreaInsets();

  const handleCapturePress = () => {
    // Animate button press
    Animated.sequence([
      Animated.timing(captureAnimation, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(captureAnimation, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    // Navigate to set reminder screen
    navigation.navigate('SetReminder' as never);
  };

  const handleIdeaPress = () => {
    // Navigate to capture screen for new ideas
    navigation.navigate('Capture' as never);
  };

  // Get reminders due today
  const getTodayReminders = () => {
    const today = new Date().toISOString().split('T')[0];
    return reminders
      .filter(reminder => reminder.date === today && reminder.status === 'pending')
      .sort((a, b) => a.time.localeCompare(b.time));
  };

  const todayReminders = getTodayReminders();
  const recentNotes = notes.slice(0, 3);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.logoContainer}>
          <View style={styles.logoImageContainer}>
            <Image 
              source={require('../../assets/Remi_logo.png')} 
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
        </View>
        <Text style={styles.title}>Remi</Text>
        <Text style={styles.subtitle}>Your private, secure memory hub</Text>
      </View>

      {/* Pinned Notes */}
      <View style={styles.pinnedSection}>
        <Text style={styles.sectionTitle}>Pinned</Text>
        {notes.filter(note => note.tags.includes('pinned')).length > 0 ? (
          notes.filter(note => note.tags.includes('pinned')).map((note) => (
            <NoteCard key={note.id} note={note} onDelete={deleteNote} isPinned={true} />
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
              onToggleComplete={toggleReminderComplete}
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
      <View style={[styles.fixedButtonContainer, { bottom: 100 + insets.bottom }]}>
        <Animated.View style={[styles.captureButtonContainer, { transform: [{ scale: captureAnimation }] }]}>
          <TouchableOpacity
            style={styles.reminderButton}
            onPress={handleCapturePress}
            activeOpacity={0.8}
          >
            <Ionicons name="add" size={24} color={Colors.white} />
            <Text style={styles.buttonText}>Set New Reminder</Text>
          </TouchableOpacity>
        </Animated.View>
        
        <TouchableOpacity
          style={styles.ideaButton}
          onPress={handleIdeaPress}
          activeOpacity={0.8}
        >
          <Ionicons name="bulb" size={24} color={Colors.white} />
          <Text style={styles.buttonText}>Have a New Idea</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingBottom: 200, // Add padding at bottom to prevent content from being hidden behind buttons
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xl,
    alignItems: 'center',
  },
  logoContainer: {
    marginBottom: Spacing.md,
  },
  logoImageContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FCE7F3',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
    overflow: 'hidden',
  },
  logoImage: {
    width: 70,
    height: 70,
    borderRadius: 35,
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
    fontWeight: '700',
  },
  subtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  fixedButtonContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 1000,
  },
  captureButtonContainer: {
    width: '100%',
    maxWidth: 400,
    marginBottom: Spacing.md,
  },
  reminderButton: {
    backgroundColor: Colors.captureButton,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    flexDirection: 'row',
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
    width: '100%',
  },
  ideaButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    flexDirection: 'row',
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
    width: '100%',
    maxWidth: 400,
  },
  buttonText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
    marginLeft: Spacing.sm,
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
