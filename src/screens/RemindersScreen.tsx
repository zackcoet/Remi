import React, { useState, useEffect, useMemo } from "react";
import { SafeAreaView, Text, View, TouchableOpacity, StyleSheet, ScrollView, Modal, Alert } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import AddCategoryModal from "../components/AddCategoryModal";
import ReminderCard from "../components/ReminderCard";
import { useApp } from "../context/AppContext";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { Category, Reminder } from "../types";

export default function RemindersScreen() {
  const navigation = useNavigation();
  const { addCategory, categories, reminders, toggleReminderComplete, deleteReminder } = useApp();
  const [showActionModal, setShowActionModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second to check for reminders that should disappear
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000); // Update every second

    return () => clearInterval(interval);
  }, []);

  // Filter out completed reminders that were completed more than 2 minutes ago
  const visibleReminders = useMemo(() => {
    const twoMinutesAgo = new Date(currentTime.getTime() - 2 * 60 * 1000);
    
    return reminders.filter(reminder => {
      // Show all pending reminders
      if (reminder.status === 'pending') {
        return true;
      }
      
      // For completed reminders, only show if completed less than 2 minutes ago
      if (reminder.status === 'done' && reminder.completedAt) {
        return reminder.completedAt > twoMinutesAgo;
      }
      
      // If no completedAt date, show it (shouldn't happen, but just in case)
      return true;
    });
  }, [reminders, currentTime]);

  const handleAddCategory = async (name: string, color: string) => {
    try {
      await addCategory(name, color);
    } catch (error) {
      console.error('Error adding category:', error);
      throw error;
    }
  };

  const handleAddCategoryPress = () => {
    setShowActionModal(false);
    setShowAddCategoryModal(true);
  };

  const handleAddReminderPress = () => {
    setShowActionModal(false);
    navigation.navigate('SetReminder' as never);
  };

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId]
    }));
  };

  // Get reminders for a specific category (using filtered reminders)
  const getRemindersByCategory = (categoryId: string): Reminder[] => {
    return visibleReminders.filter(reminder => reminder.categoryId === categoryId);
  };

  const renderCategoryCard = (category: Category) => {
    const isExpanded = expandedCategories[category.id] || false;
    const categoryReminders = getRemindersByCategory(category.id);
    const pendingReminders = categoryReminders.filter(r => r.status === 'pending');
    const completedReminders = categoryReminders.filter(r => r.status === 'done');

    return (
      <View
        key={category.id}
        style={[styles.categoryCard, { backgroundColor: category.color + '15', borderLeftColor: category.color }]}
      >
        <TouchableOpacity
          style={styles.categoryHeader}
          onPress={() => toggleCategory(category.id)}
          activeOpacity={0.7}
        >
          <View style={styles.categoryCardContent}>
            <View style={[styles.categoryColorDot, { backgroundColor: category.color }]} />
            <View style={styles.categoryHeaderText}>
              <Text style={styles.categoryName}>{category.name}</Text>
              <Text style={styles.categoryCount}>
                {categoryReminders.length} {categoryReminders.length === 1 ? 'reminder' : 'reminders'}
              </Text>
            </View>
          </View>
          <Ionicons 
            name={isExpanded ? "chevron-up" : "chevron-down"} 
            size={20} 
            color={Colors.textSecondary} 
          />
        </TouchableOpacity>

        {isExpanded && (
          <View style={styles.dropdownContent}>
            {categoryReminders.length === 0 ? (
              <View style={styles.emptyCategoryState}>
                <Ionicons name="checkmark-circle-outline" size={32} color={Colors.textLight} />
                <Text style={styles.emptyCategoryText}>No reminders in this category</Text>
              </View>
            ) : (
              <>
                {pendingReminders.length > 0 && (
                  <View style={styles.reminderSection}>
                    <Text style={styles.sectionTitle}>Pending</Text>
                    {pendingReminders.map((reminder) => (
                      <ReminderCard
                        key={reminder.id}
                        reminder={reminder}
                        onToggleComplete={toggleReminderComplete}
                        onDelete={deleteReminder}
                      />
                    ))}
                  </View>
                )}
                {completedReminders.length > 0 && (
                  <View style={styles.reminderSection}>
                    <Text style={styles.sectionTitle}>Completed</Text>
                    {completedReminders.map((reminder) => (
                      <ReminderCard
                        key={reminder.id}
                        reminder={reminder}
                        onToggleComplete={toggleReminderComplete}
                        onDelete={deleteReminder}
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

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Reminders</Text>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => setShowActionModal(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="add-circle" size={28} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {categories.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="folder-outline" size={64} color={Colors.textLight} />
              <Text style={styles.emptyTitle}>No Categories Yet</Text>
              <Text style={styles.emptySubtitle}>
                Tap the + button to create your first category
              </Text>
            </View>
          ) : (
            <View style={styles.categoriesList}>
              {categories.map(renderCategoryCard)}
            </View>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={showActionModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowActionModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowActionModal(false)}
        >
          <View style={styles.modalContent} onStartShouldSetResponder={() => true}>
            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleAddCategoryPress}
              activeOpacity={0.7}
            >
              <Ionicons name="folder-outline" size={24} color={Colors.primary} />
              <Text style={styles.modalButtonText}>Add Category</Text>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={styles.modalButton}
              onPress={handleAddReminderPress}
              activeOpacity={0.7}
            >
              <Ionicons name="add-circle-outline" size={24} color={Colors.primary} />
              <Text style={styles.modalButtonText}>Add Reminder</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <AddCategoryModal
        visible={showAddCategoryModal}
        onClose={() => setShowAddCategoryModal(false)}
        onSave={handleAddCategory}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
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
    fontSize: 32,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  addButton: {
    padding: Spacing.sm,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 24,
    paddingBottom: Spacing.xl,
  },
  categoriesList: {
    gap: Spacing.md,
  },
  categoryCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.sm,
    borderLeftWidth: 4,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  categoryCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryHeaderText: {
    flex: 1,
    marginLeft: Spacing.sm,
  },
  categoryColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  categoryName: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  categoryCount: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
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
    paddingHorizontal: Spacing.xl,
  },
  dropdownContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.xs,
  },
  reminderSection: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    marginTop: Spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emptyCategoryState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xl,
  },
  emptyCategoryText: {
    ...Typography.body,
    color: Colors.textLight,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    width: '80%',
    maxWidth: 300,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.background,
  },
  modalButtonText: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginLeft: Spacing.md,
  },
});

