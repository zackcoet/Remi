import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Reminder } from '../types';

interface ReminderCardProps {
  reminder: Reminder;
  onToggleComplete: (reminderId: string) => void;
  onPress?: (reminder: Reminder) => void;
  onDelete?: (reminderId: string) => void;
}

const ReminderCard: React.FC<ReminderCardProps> = ({ 
  reminder, 
  onToggleComplete, 
  onPress,
  onDelete
}) => {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };

  const formatDate = (date: string) => {
    const reminderDate = new Date(date);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date === today.toISOString().split('T')[0]) {
      return 'Today';
    } else if (date === tomorrow.toISOString().split('T')[0]) {
      return 'Tomorrow';
    } else {
      return reminderDate.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  const getCategoryColor = (categoryName: string) => {
    const colors: { [key: string]: string } = {
      work: Colors.work,
      personal: Colors.personal,
      health: Colors.health,
      ideas: Colors.ideas,
      shopping: Colors.shopping,
    };
    return colors[categoryName.toLowerCase()] || Colors.primary;
  };

  const isCompleted = reminder.status === 'done';
  const categoryColor = getCategoryColor(reminder.categoryName);

  return (
    <TouchableOpacity
      style={[
        styles.container,
        isCompleted && styles.completedContainer
      ]}
      onPress={() => onPress?.(reminder)}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <TouchableOpacity
          style={[
            styles.checkbox,
            { borderColor: categoryColor },
            isCompleted && { backgroundColor: categoryColor }
          ]}
          onPress={() => onToggleComplete(reminder.id)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          {isCompleted && (
            <Ionicons name="checkmark" size={16} color={Colors.white} />
          )}
        </TouchableOpacity>

        <View style={styles.textContent}>
          <Text style={[
            styles.title,
            isCompleted && styles.completedText
          ]}>
            {reminder.title}
          </Text>
          
          <View style={styles.metaInfo}>
            <Text style={[
              styles.time,
              isCompleted && styles.completedText
            ]}>
              {formatTime(reminder.time)}
            </Text>
            <Text style={[
              styles.date,
              isCompleted && styles.completedText
            ]}>
              {formatDate(reminder.date)}
            </Text>
          </View>
        </View>

        <View style={styles.rightSection}>
          <View style={[styles.categoryTag, { backgroundColor: categoryColor + '20' }]}>
            <Text style={[styles.categoryText, { color: categoryColor }]}>
              {reminder.categoryName.charAt(0).toUpperCase() + reminder.categoryName.slice(1)}
            </Text>
          </View>
          
          {onDelete && (
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => onDelete(reminder.id)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={16} color={Colors.textLight} />
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  completedContainer: {
    opacity: 0.6,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: Spacing.md,
  },
  textContent: {
    flex: 1,
  },
  title: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: Spacing.xs,
  },
  completedText: {
    color: Colors.textLight,
    textDecorationLine: 'line-through',
  },
  metaInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  time: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
    marginRight: Spacing.sm,
  },
  date: {
    ...Typography.caption,
    color: Colors.textLight,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryTag: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: 16,
    marginRight: Spacing.sm,
  },
  categoryText: {
    ...Typography.small,
    fontWeight: '500',
  },
  deleteButton: {
    padding: Spacing.xs,
  },
});

export default ReminderCard;
