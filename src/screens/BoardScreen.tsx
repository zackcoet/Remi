import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { useApp } from '../context/AppContext';
import CategoryDropdown from '../components/CategoryDropdown';
import AddCategoryModal from '../components/AddCategoryModal';
import { FirebaseService } from '../services/firebaseService';
import { Category, Reminder } from '../types';

const BoardScreen = () => {
  const { categories, reminders, toggleReminderComplete, deleteReminder, addReminder, addCategory } = useApp();
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Group reminders by category
  const getRemindersByCategory = (categoryId: string) => {
    return reminders.filter(reminder => reminder.categoryId === categoryId);
  };

  const handleAddCategory = async (name: string, color: string) => {
    try {
      setIsLoading(true);
      console.log('Creating category:', { name, color });
      await addCategory(name, color);
      console.log('Category created successfully');
      // Categories will be automatically updated via context
    } catch (error) {
      console.error('Error creating category:', error);
      Alert.alert('Error', `Failed to create category: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddReminder = (categoryId: string) => {
    // Navigate to SetReminderScreen with pre-selected category
    // For now, just show an alert
    const category = categories.find(c => c.id === categoryId);
    Alert.alert(
      'Add Reminder',
      `Add a new reminder to ${category?.name} category?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Add', onPress: () => {
          // TODO: Navigate to SetReminderScreen with categoryId
          console.log('Add reminder to category:', categoryId);
        }}
      ]
    );
  };

  const renderCategory = (category: Category) => {
    const categoryReminders = getRemindersByCategory(category.id);
    
    return (
      <CategoryDropdown
        key={category.id}
        category={category}
        reminders={categoryReminders}
        onToggleComplete={toggleReminderComplete}
        onAddReminder={handleAddReminder}
        onDeleteReminder={deleteReminder}
      />
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Memory Board</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowAddCategoryModal(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="add-circle" size={28} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Categories List */}
      <ScrollView
        style={styles.categoriesContainer}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {categories.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="grid-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>No Categories Yet</Text>
            <Text style={styles.emptySubtitle}>
              Create your first category to organize your reminders
            </Text>
            <TouchableOpacity
              style={styles.createFirstButton}
              onPress={() => setShowAddCategoryModal(true)}
            >
              <Text style={styles.createFirstButtonText}>Create Category</Text>
            </TouchableOpacity>
          </View>
        ) : (
          categories.map(renderCategory)
        )}
      </ScrollView>

      {/* Add Category Modal */}
      <AddCategoryModal
        visible={showAddCategoryModal}
        onClose={() => setShowAddCategoryModal(false)}
        onSave={handleAddCategory}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  title: {
    ...Typography.h1,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  addButton: {
    padding: Spacing.sm,
  },
  categoriesContainer: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 120,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxl * 2,
  },
  emptyTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    fontWeight: '600',
  },
  emptySubtitle: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.xl,
  },
  createFirstButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  createFirstButtonText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
  },
});

export default BoardScreen;
