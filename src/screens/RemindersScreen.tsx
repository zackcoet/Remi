import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Text, View, TouchableOpacity, StyleSheet, ScrollView, Modal, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import AddCategoryModal from "../components/AddCategoryModal";
import { useApp } from "../context/AppContext";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { fetchAllCategoryReminders, type ReminderListItem } from "../services/reminderStorage";
import { formatLocalDateTime } from "../utils/dateUtils";
import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

type ReminderCategoryGroup = {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  reminders: ReminderListItem[];
};

export default function RemindersScreen() {
  const navigation = useNavigation();
  const { addCategory } = useApp();
  const [reminders, setReminders] = useState<ReminderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

  // Group reminders by category (only pending reminders within 3 months)
  const groupedReminders = useMemo<ReminderCategoryGroup[]>(() => {
    const map = new Map<string, ReminderCategoryGroup>();

    // Calculate 3 months from today
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Start of today
    const threeMonthsFromNow = new Date();
    threeMonthsFromNow.setMonth(threeMonthsFromNow.getMonth() + 3);
    threeMonthsFromNow.setHours(23, 59, 59, 999); // End of target date

    // Filter to only pending reminders within 3 months
    const pendingReminders = reminders.filter(r => {
      // Only show pending reminders
      if (r.status !== "pending" && r.status) {
        return false;
      }

      // Filter by date: only show reminders within 3 months
      if (!r.datetime) {
        return false; // Skip reminders without datetime
      }

      const reminderDate = new Date(r.datetime);
      return reminderDate >= today && reminderDate <= threeMonthsFromNow;
    });

    // Sort all reminders chronologically (soonest first)
    pendingReminders.sort((a, b) => {
      if (!a.datetime && !b.datetime) return 0;
      if (!a.datetime) return 1;
      if (!b.datetime) return -1;
      return a.datetime.getTime() - b.datetime.getTime(); // Ascending (soonest first)
    });

    // Group by category
    for (const r of pendingReminders) {
      const key = r.categoryId;
      const existing = map.get(key);
      const color = r.categoryColor ?? Colors.primary;

      if (!existing) {
        map.set(key, {
          categoryId: r.categoryId,
          categoryName: r.categoryName,
          categoryColor: color,
          reminders: [r],
        });
      } else {
        existing.reminders.push(r);
      }
    }

    // Sort categories by earliest reminder date (soonest first)
    const sortedGroups = Array.from(map.values()).sort((a, b) => {
      const aEarliest = a.reminders[0]?.datetime;
      const bEarliest = b.reminders[0]?.datetime;
      
      if (!aEarliest && !bEarliest) return 0;
      if (!aEarliest) return 1;
      if (!bEarliest) return -1;
      
      return aEarliest.getTime() - bEarliest.getTime(); // Ascending (soonest first)
    });

    return sortedGroups;
  }, [reminders]);

  // Load reminders function
  const loadReminders = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchAllCategoryReminders();
      setReminders(data);
    } catch (err) {
      console.log("Error loading reminders:", err);
      setError("Failed to load reminders");
    } finally {
      setLoading(false);
    }
  }, []);

  // Run once on mount
  useEffect(() => {
    loadReminders();
  }, [loadReminders]);

  // Run every time screen regains focus (after Create Reminder → goBack)
  useFocusEffect(
    useCallback(() => {
      loadReminders();
    }, [loadReminders])
  );

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories(prev => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  const handleDeleteReminder = async (reminderId: string, categoryId: string) => {
    try {
      // Delete from Firestore
      const reminderRef = doc(db, "categories", categoryId, "reminders", reminderId);
      await deleteDoc(reminderRef);
      console.log("✅ RemindersScreen: Deleted reminder", reminderId);

      // Update local state immediately
      setReminders(prev => prev.filter(r => r.id !== reminderId));
    } catch (error) {
      console.error("❌ RemindersScreen: Error deleting reminder:", error);
      // Optionally show an error message to the user
    }
  };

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
    navigation.navigate('NewReminder' as never);
  };

  const formatDateTime = (datetime: Date | null): string => {
    if (!datetime) return '';
    return formatLocalDateTime(datetime);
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

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading reminders...</Text>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.error} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : reminders.length === 0 ? (
            <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={64} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No Reminders Yet</Text>
              <Text style={styles.emptySubtitle}>
            Tap the + button to create your first reminder
              </Text>
            </View>
          ) : (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {groupedReminders.map(group => {
            const isExpanded = expandedCategories[group.categoryId] ?? false;
            const reminderCount = group.reminders.length;
            const cardBackground = group.categoryColor + "15";

            return (
              <View
                key={group.categoryId}
                style={[
                  styles.categoryCard,
                  { backgroundColor: cardBackground, borderLeftColor: group.categoryColor },
                ]}
              >
                <TouchableOpacity
                  style={styles.categoryHeader}
                  onPress={() => toggleCategory(group.categoryId)}
                  activeOpacity={0.7}
                >
                  <View style={styles.categoryCardContent}>
                    <View
                      style={[
                        styles.categoryColorDot,
                        { backgroundColor: group.categoryColor },
                      ]}
                    />
                    <View style={styles.categoryHeaderText}>
                      <Text style={styles.categoryName}>{group.categoryName}</Text>
                      <Text style={styles.categoryCount}>
                        {reminderCount} {reminderCount === 1 ? "reminder" : "reminders"}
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
                    {group.reminders.map(item => (
                      <View key={item.id} style={styles.reminderItem}>
                        <View style={[styles.reminderColorDot, { backgroundColor: group.categoryColor }]} />
                        <View style={styles.reminderContent}>
                          <Text style={styles.reminderText}>{item.reminder}</Text>
                          {item.datetime ? (
                            <Text style={styles.datetimeText}>
                              {formatDateTime(item.datetime)}
                            </Text>
                          ) : null}
                        </View>
                        <TouchableOpacity
                          style={styles.completionButton}
                          onPress={() => handleDeleteReminder(item.id, item.categoryId)}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons name="ellipse-outline" size={24} color={Colors.textSecondary} />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  errorText: {
    ...Typography.body,
    color: Colors.error,
    marginTop: Spacing.md,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: Spacing.xl,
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
  categoryColorDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  categoryHeaderText: {
    flex: 1,
    marginLeft: Spacing.sm,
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
  dropdownContent: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.xs,
  },
  reminderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  reminderColorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: Spacing.md,
  },
  reminderContent: {
    flex: 1,
  },
  reminderText: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: Spacing.xs,
  },
  datetimeText: {
    ...Typography.caption,
    color: Colors.textLight,
    fontSize: 12,
  },
  completionButton: {
    padding: Spacing.xs,
    marginLeft: Spacing.sm,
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

