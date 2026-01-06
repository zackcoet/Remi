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

type TimeHorizonGroup = {
  horizon: 'today' | 'thisWeek' | 'later';
  title: string;
  reminders: ReminderListItem[];
  isBackground?: boolean; // For imported reminders
};

export default function RemindersScreen() {
  const navigation = useNavigation();
  const { addCategory } = useApp();
  const [reminders, setReminders] = useState<ReminderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showActionModal, setShowActionModal] = useState(false);
  const [showAddCategoryModal, setShowAddCategoryModal] = useState(false);
  const [expandedHorizons, setExpandedHorizons] = useState<Record<string, boolean>>({
    today: true,
    thisWeek: true,
    later: false, // Collapsed by default
  });

  // Group reminders by time horizon (Today, This Week, Later)
  const groupedByHorizon = useMemo<TimeHorizonGroup[]>(() => {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);
    
    const endOfToday = new Date(today);
    endOfToday.setHours(23, 59, 59, 999);
    
    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + 7);
    endOfWeek.setHours(23, 59, 59, 999);
    
    const threeMonthsFromNow = new Date(today);
    threeMonthsFromNow.setMonth(today.getMonth() + 3);
    threeMonthsFromNow.setHours(23, 59, 59, 999);

    // Filter to only pending reminders within 3 months
    const pendingReminders = reminders.filter(r => {
      if (r.status !== "pending" && r.status) {
        return false;
      }
      if (!r.datetime) {
        return false;
      }
      const reminderDate = new Date(r.datetime);
      return reminderDate >= today && reminderDate <= threeMonthsFromNow;
    });

    // Sort chronologically (soonest first)
    pendingReminders.sort((a, b) => {
      if (!a.datetime && !b.datetime) return 0;
      if (!a.datetime) return 1;
      if (!b.datetime) return -1;
      return a.datetime.getTime() - b.datetime.getTime();
    });

    // Group by time horizon
    const todayReminders: ReminderListItem[] = [];
    const thisWeekReminders: ReminderListItem[] = [];
    const laterReminders: ReminderListItem[] = [];

    pendingReminders.forEach(r => {
      if (!r.datetime) return;
      
      const reminderDate = new Date(r.datetime);
      const hoursUntilReminder = (reminderDate.getTime() - now.getTime()) / (1000 * 60 * 60);
      
      // Auto-promote: if within 48 hours, move to Today/This Week
      const isWithin48Hours = hoursUntilReminder <= 48;
      
      // Check if imported (calendar or gmail)
      const isImported = r.source === 'calendar_import' || r.source === 'gmail_import';
      
      if (reminderDate <= endOfToday || (isWithin48Hours && !isImported)) {
        todayReminders.push(r);
      } else if (reminderDate <= endOfWeek || (isWithin48Hours && !isImported)) {
        thisWeekReminders.push(r);
      } else {
        // Imported reminders default to "Later" and are marked as background
        laterReminders.push(r);
      }
    });

    const groups: TimeHorizonGroup[] = [];

    if (todayReminders.length > 0) {
      groups.push({
        horizon: 'today',
        title: 'Today',
        reminders: todayReminders,
      });
    }

    if (thisWeekReminders.length > 0) {
      groups.push({
        horizon: 'thisWeek',
        title: 'This Week',
        reminders: thisWeekReminders,
      });
    }

    if (laterReminders.length > 0) {
      // Separate imported (background) from regular reminders
      const backgroundReminders = laterReminders.filter(r => 
        r.source === 'calendar_import' || r.source === 'gmail_import'
      );
      const regularReminders = laterReminders.filter(r => 
        r.source !== 'calendar_import' && r.source !== 'gmail_import'
      );

      if (regularReminders.length > 0) {
        groups.push({
          horizon: 'later',
          title: 'Later',
          reminders: regularReminders,
        });
      }

      if (backgroundReminders.length > 0) {
        groups.push({
          horizon: 'later',
          title: 'Background',
          reminders: backgroundReminders,
          isBackground: true,
        });
      }
    }

    return groups;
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

  const toggleHorizon = (horizon: string, isBackground?: boolean) => {
    const key = isBackground ? `${horizon}-background` : horizon;
    setExpandedHorizons(prev => ({
      ...prev,
      [key]: !prev[key],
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
      ) : groupedByHorizon.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle-outline" size={64} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No Upcoming Reminders</Text>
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
          {groupedByHorizon.map((group, groupIndex) => {
            const key = group.isBackground ? `${group.horizon}-background` : group.horizon;
            const isExpanded = expandedHorizons[key] ?? (group.horizon !== 'later');
            const reminderCount = group.reminders.length;
            const isBackground = group.isBackground || false;

            return (
              <View
                key={`${group.horizon}-${groupIndex}`}
                style={[
                  styles.horizonCard,
                  isBackground && styles.horizonCardBackground,
                ]}
              >
                <TouchableOpacity
                  style={styles.horizonHeader}
                  onPress={() => toggleHorizon(group.horizon, group.isBackground)}
                  activeOpacity={0.7}
                >
                  <View style={styles.horizonHeaderContent}>
                    <Text style={[
                      styles.horizonTitle,
                      isBackground && styles.horizonTitleBackground,
                    ]}>
                      {group.title}
                    </Text>
                    <Text style={[
                      styles.horizonCount,
                      isBackground && styles.horizonCountBackground,
                    ]}>
                      {reminderCount} {reminderCount === 1 ? "reminder" : "reminders"}
                    </Text>
                  </View>
                  <Ionicons
                    name={isExpanded ? "chevron-up" : "chevron-down"}
                    size={20}
                    color={isBackground ? Colors.textLight : Colors.textSecondary}
                  />
                </TouchableOpacity>

                {isExpanded && (
                  <View style={styles.horizonContent}>
                    {group.reminders.map(item => {
                      const isImported = item.source === 'calendar_import' || item.source === 'gmail_import';
                      const categoryColor = item.categoryColor ?? Colors.primary;
                      
                      return (
                        <View 
                          key={item.id} 
                          style={[
                            styles.reminderItem,
                            isBackground && styles.reminderItemBackground,
                          ]}
                        >
                          <View style={[styles.reminderColorDot, { backgroundColor: categoryColor }]} />
                          <View style={styles.reminderContent}>
                            <View style={styles.reminderHeader}>
                              <Text style={[
                                styles.reminderText,
                                isBackground && styles.reminderTextBackground,
                              ]}>
                                {item.reminder}
                              </Text>
                              {isImported && (
                                <View style={styles.importedBadge}>
                                  <Text style={styles.importedBadgeText}>
                                    {item.source === 'calendar_import' ? 'Calendar' : 'Gmail'}
                                  </Text>
                                </View>
                              )}
                            </View>
                            {item.datetime ? (
                              <Text style={[
                                styles.datetimeText,
                                isBackground && styles.datetimeTextBackground,
                              ]}>
                                {formatDateTime(item.datetime)}
                              </Text>
                            ) : null}
                          </View>
                          <TouchableOpacity
                            style={styles.completionButton}
                            onPress={() => handleDeleteReminder(item.id, item.categoryId)}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Ionicons 
                              name="ellipse-outline" 
                              size={24} 
                              color={isBackground ? Colors.textLight : Colors.textSecondary} 
                            />
                          </TouchableOpacity>
                        </View>
                      );
                    })}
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
  horizonCard: {
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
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
  horizonCardBackground: {
    backgroundColor: Colors.background,
    opacity: 0.8,
  },
  horizonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  horizonHeaderContent: {
    flex: 1,
  },
  horizonTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: 2,
  },
  horizonTitleBackground: {
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  horizonCount: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  horizonCountBackground: {
    color: Colors.textLight,
  },
  horizonContent: {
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
  reminderItemBackground: {
    backgroundColor: Colors.background,
    opacity: 0.9,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: Spacing.xs,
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
    flex: 1,
  },
  reminderTextBackground: {
    color: Colors.textSecondary,
    fontWeight: '400',
  },
  datetimeText: {
    ...Typography.caption,
    color: Colors.textLight,
    fontSize: 12,
  },
  datetimeTextBackground: {
    color: Colors.textLight,
    opacity: 0.7,
  },
  importedBadge: {
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.xs,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
    marginLeft: Spacing.xs,
  },
  importedBadgeText: {
    ...Typography.small,
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '500',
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


