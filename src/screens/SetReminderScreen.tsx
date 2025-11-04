import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Reminder, Category } from '../types';
import { useApp } from '../context/AppContext';

const SetReminderScreen = () => {
  const { addReminder, categories } = useApp();
  const navigation = useNavigation();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState(new Date());
  const [time, setTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [repeat, setRepeat] = useState<'none' | 'daily' | 'weekly' | 'monthly'>('none');
  const [earlyReminder, setEarlyReminder] = useState(false);
  const [earlyReminderMinutes, setEarlyReminderMinutes] = useState(30);
  const [isSaving, setIsSaving] = useState(false);

  // Set default category when categories load
  React.useEffect(() => {
    if (categories.length > 0 && !category) {
      setCategory(categories[0].id);
    }
  }, [categories, category]);

  const repeatOptions = [
    { id: 'none', name: 'None' },
    { id: 'daily', name: 'Daily' },
    { id: 'weekly', name: 'Weekly' },
    { id: 'monthly', name: 'Monthly' },
  ];

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', { 
      weekday: 'short',
      month: 'short', 
      day: 'numeric',
      year: 'numeric'
    });
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  const handleSaveReminder = async () => {
    if (!title.trim()) {
      Alert.alert('Missing Title', 'Please enter a reminder title.');
      return;
    }

    setIsSaving(true);

    try {
      const reminder: Omit<Reminder, 'id' | 'createdAt' | 'updatedAt'> = {
        title: title.trim(),
        categoryId: category,
        categoryName: categories.find(c => c.id === category)?.name || category,
        date: date.toISOString().split('T')[0],
        time: time.toTimeString().split(' ')[0].substring(0, 5),
        repeat,
        earlyReminder,
        earlyReminderMinutes,
        status: 'pending',
      };

      await addReminder(reminder);
      Alert.alert('Success', 'Reminder saved successfully!', [
        {
          text: 'OK',
          onPress: () => {
            // Navigate to Reminders screen to show the newly added reminder
            navigation.navigate('Main' as never, { screen: 'Reminders' } as never);
          }
        }
      ]);
      
      // Reset form
      setTitle('');
      setCategory(categories[0]?.id || '');
      setDate(new Date());
      setTime(new Date());
      setRepeat('none');
      setEarlyReminder(false);
      setEarlyReminderMinutes(30);
    } catch (error) {
      Alert.alert('Error', 'Failed to save reminder. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const renderCategory = (cat: typeof categories[0]) => (
    <TouchableOpacity
      key={cat.id}
      style={[
        styles.categoryChip,
        { backgroundColor: cat.color + '20' },
        category === cat.id && { backgroundColor: cat.color }
      ]}
      onPress={() => setCategory(cat.id)}
    >
      <Text style={[
        styles.categoryText,
        { color: cat.color },
        category === cat.id && { color: Colors.white }
      ]}>
        {cat.name}
      </Text>
    </TouchableOpacity>
  );

  const renderRepeatOption = (option: typeof repeatOptions[0]) => (
    <TouchableOpacity
      key={option.id}
      style={[
        styles.repeatOption,
        repeat === option.id && styles.selectedRepeatOption
      ]}
      onPress={() => setRepeat(option.id as any)}
    >
      <Text style={[
        styles.repeatText,
        repeat === option.id && styles.selectedRepeatText
      ]}>
        {option.name}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Set New Reminder</Text>
          <Text style={styles.subtitle}>Create a reminder to stay on track</Text>
        </View>

        {/* Mic Button */}
        <View style={styles.micContainer}>
          <TouchableOpacity
            style={styles.micButton}
            onPress={() => {
              // TODO: Implement voice recording
              Alert.alert('Voice Recording', 'Voice recording feature coming soon!');
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="mic-outline" size={24} color={Colors.white} />
            <Text style={styles.micButtonText}>Tap to speak</Text>
          </TouchableOpacity>
        </View>

        {/* Title Input */}
        <View style={styles.section}>
          <Text style={styles.label}>What do you need to remember?</Text>
          <TextInput
            style={styles.textInput}
            placeholder="Enter your reminder..."
            placeholderTextColor={Colors.textLight}
            value={title}
            onChangeText={setTitle}
            multiline
          />
        </View>

        {/* Category Selection */}
        <View style={styles.section}>
          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryContainer}>
            {categories.map(renderCategory)}
          </View>
        </View>

        {/* Date & Time Selection */}
        <View style={styles.section}>
          <Text style={styles.label}>Date & Time</Text>
          
          <TouchableOpacity
            style={styles.dateTimeButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={20} color={Colors.primary} />
            <Text style={styles.dateTimeText}>{formatDate(date)}</Text>
            <Ionicons name="chevron-down" size={16} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.dateTimeButton}
            onPress={() => setShowTimePicker(true)}
          >
            <Ionicons name="time-outline" size={20} color={Colors.primary} />
            <Text style={styles.dateTimeText}>{formatTime(time)}</Text>
            <Ionicons name="chevron-down" size={16} color={Colors.textLight} />
          </TouchableOpacity>
        </View>

        {/* Repeat Options */}
        <View style={styles.section}>
          <Text style={styles.label}>Repeat</Text>
          <View style={styles.repeatContainer}>
            {repeatOptions.map(renderRepeatOption)}
          </View>
        </View>

        {/* Early Reminder */}
        <View style={styles.section}>
          <View style={styles.toggleRow}>
            <View style={styles.toggleInfo}>
              <Text style={styles.label}>Early Reminder</Text>
              <Text style={styles.toggleSubtext}>
                Get notified {earlyReminderMinutes} minutes before
              </Text>
            </View>
            <TouchableOpacity
              style={[
                styles.toggle,
                earlyReminder && styles.toggleActive
              ]}
              onPress={() => setEarlyReminder(!earlyReminder)}
            >
              <View style={[
                styles.toggleThumb,
                earlyReminder && styles.toggleThumbActive
              ]} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Save Button */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.saveButton, isSaving && styles.disabledButton]}
            onPress={handleSaveReminder}
            disabled={isSaving}
          >
            <Text style={styles.saveButtonText}>
              {isSaving ? 'Saving...' : 'Save Reminder'}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Date Picker */}
      {showDatePicker && (
        <DateTimePicker
          value={date}
          mode="date"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selectedDate) => {
            setShowDatePicker(false);
            if (selectedDate) {
              setDate(selectedDate);
            }
          }}
        />
      )}

      {/* Time Picker */}
      {showTimePicker && (
        <DateTimePicker
          value={time}
          mode="time"
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={(event, selectedTime) => {
            setShowTimePicker(false);
            if (selectedTime) {
              setTime(selectedTime);
            }
          }}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    paddingVertical: Spacing.lg,
    alignItems: 'center',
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
  micContainer: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  micButton: {
    backgroundColor: '#00AEEF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: 50,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  micButtonText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
    marginLeft: Spacing.sm,
  },
  section: {
    marginBottom: Spacing.lg,
  },
  label: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  textInput: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Typography.body,
    color: Colors.textPrimary,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  categoryChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 16,
  },
  categoryText: {
    ...Typography.caption,
    fontWeight: '500',
  },
  dateTimeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  dateTimeText: {
    ...Typography.body,
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
    flex: 1,
  },
  repeatContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  repeatOption: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selectedRepeatOption: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  repeatText: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  selectedRepeatText: {
    color: Colors.white,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  toggleInfo: {
    flex: 1,
  },
  toggleSubtext: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  toggle: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.border,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: Colors.primary,
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
  buttonContainer: {
    paddingVertical: Spacing.xl,
  },
  saveButton: {
    backgroundColor: Colors.success,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  disabledButton: {
    backgroundColor: Colors.textLight,
  },
  saveButtonText: {
    ...Typography.h3,
    color: Colors.white,
    fontWeight: '600',
  },
});

export default SetReminderScreen;
