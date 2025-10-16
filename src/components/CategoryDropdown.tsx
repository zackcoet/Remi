import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Category, Reminder } from '../types';
import ReminderCard from './ReminderCard';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface CategoryDropdownProps {
  category: Category;
  reminders: Reminder[];
  onToggleComplete: (reminderId: string) => void;
  onAddReminder: (categoryId: string) => void;
  onDeleteReminder: (reminderId: string) => void;
}

const CategoryDropdown: React.FC<CategoryDropdownProps> = ({
  category,
  reminders,
  onToggleComplete,
  onAddReminder,
  onDeleteReminder,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggleExpanded = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded(!isExpanded);
    
    Animated.timing(rotateAnim, {
      toValue: isExpanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const rotateInterpolate = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  const pendingReminders = reminders.filter(r => r.status === 'pending');
  const completedReminders = reminders.filter(r => r.status === 'done');

  return (
    <View style={styles.container}>
      {/* Category Header */}
      <TouchableOpacity
        style={[styles.header, { backgroundColor: category.color }]}
        onPress={toggleExpanded}
        activeOpacity={0.8}
      >
        <View style={styles.headerLeft}>
          <Text style={styles.categoryName}>{category.name}</Text>
          <Text style={styles.reminderCount}>
            {pendingReminders.length} pending, {completedReminders.length} completed
          </Text>
        </View>
        
        <View style={styles.headerRight}>
          <TouchableOpacity
            onPress={() => onAddReminder(category.id)}
            style={styles.addButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="add-circle-outline" size={24} color={Colors.white} />
          </TouchableOpacity>
          
          <Animated.View style={{ transform: [{ rotate: rotateInterpolate }] }}>
            <Ionicons name="chevron-down" size={22} color={Colors.white} />
          </Animated.View>
        </View>
      </TouchableOpacity>

      {/* Expanded Content */}
      {isExpanded && (
        <View style={styles.content}>
          {reminders.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="add-circle-outline" size={32} color={Colors.textLight} />
              <Text style={styles.emptyText}>No reminders yet</Text>
              <Text style={styles.emptySubtext}>
                Tap the + button to add your first reminder
              </Text>
            </View>
          ) : (
            <>
              {/* Pending Reminders */}
              {pendingReminders.length > 0 && (
                <View style={styles.reminderSection}>
                  <Text style={styles.sectionTitle}>Pending</Text>
                  {pendingReminders.map((reminder) => (
                    <ReminderCard
                      key={reminder.id}
                      reminder={reminder}
                      onToggleComplete={onToggleComplete}
                      onDelete={onDeleteReminder}
                    />
                  ))}
                </View>
              )}

              {/* Completed Reminders */}
              {completedReminders.length > 0 && (
                <View style={styles.reminderSection}>
                  <Text style={styles.sectionTitle}>Completed</Text>
                  {completedReminders.map((reminder) => (
                    <ReminderCard
                      key={reminder.id}
                      reminder={reminder}
                      onToggleComplete={onToggleComplete}
                      onDelete={onDeleteReminder}
                    />
                  ))}
                </View>
              )}
            </>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
  },
  headerLeft: {
    flex: 1,
  },
  categoryName: {
    ...Typography.h3,
    color: Colors.white,
    fontWeight: '600',
    marginBottom: 2,
  },
  reminderCount: {
    ...Typography.caption,
    color: Colors.white,
    opacity: 0.8,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addButton: {
    marginRight: Spacing.sm,
  },
  content: {
    padding: Spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.sm,
    fontWeight: '500',
  },
  emptySubtext: {
    ...Typography.caption,
    color: Colors.textLight,
    textAlign: 'center',
    marginTop: Spacing.xs,
  },
  reminderSection: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});

export default CategoryDropdown;
