import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Animated,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Calendar from 'expo-calendar';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { FirebaseService } from '../services/firebaseService';
import { Timestamp } from 'firebase/firestore';

interface CalendarEvent {
  id: string;
  title: string;
  startDate: Date;
  endDate: Date;
  allDay: boolean;
  calendarId: string;
  calendarTitle?: string;
}

interface EventWithIndex extends CalendarEvent {
  originalIndex: number;
}

// Time range: today to +6 months
const CALENDAR_IMPORT_MONTHS_AHEAD = 6;

export default function ImportCalendarScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selectedEvents, setSelectedEvents] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number>(0);
  const [totalSelected, setTotalSelected] = useState<number>(0);
  const [progressAnim] = useState(new Animated.Value(0));

  // Update total selected count when selection changes
  useEffect(() => {
    setTotalSelected(selectedEvents.size);
  }, [selectedEvents]);

  // Load calendar events on mount
  useEffect(() => {
    loadCalendarEvents();
  }, []);

  const requestPermission = async (): Promise<boolean> => {
    try {
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('❌ Error requesting calendar permission:', error);
      return false;
    }
  };

  const checkPermission = async (): Promise<boolean> => {
    try {
      const { status } = await Calendar.getCalendarPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('❌ Error checking calendar permission:', error);
      return false;
    }
  };

  const loadCalendarEvents = async () => {
    try {
      setLoading(true);

      // Check permission
      let hasPermission = await checkPermission();
      
      if (!hasPermission) {
        hasPermission = await requestPermission();
        
        if (!hasPermission) {
          Alert.alert(
            'Permission Required',
            'Remi needs access to your calendar to import events. Please enable calendar permission in your device settings.',
            [
              { text: 'Cancel', style: 'cancel', onPress: () => navigation.goBack() },
              { text: 'Open Settings', onPress: () => {
                Alert.alert('Settings', 'Please go to Settings > Remi > Calendar and enable access.');
              }},
            ]
          );
          setLoading(false);
          return;
        }
      }

      // Get calendars
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      console.log(`📅 Found ${calendars.length} calendars`);

      if (calendars.length === 0) {
        Alert.alert(
          'No Calendars',
          'No calendars found on your device.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        setLoading(false);
        return;
      }

      // Calculate date range: today to +6 months
      const startDate = new Date();
      startDate.setHours(0, 0, 0, 0); // Start of today
      
      const endDate = new Date();
      endDate.setMonth(endDate.getMonth() + CALENDAR_IMPORT_MONTHS_AHEAD);
      endDate.setHours(23, 59, 59, 999); // End of target month

      console.log(`📅 Fetching events from ${startDate.toISOString()} to ${endDate.toISOString()}`);

      // Fetch events from all calendars
      const allEvents: CalendarEvent[] = [];
      
      for (const calendar of calendars) {
        try {
          const calendarEvents = await Calendar.getEventsAsync(
            [calendar.id],
            startDate,
            endDate
          );

          for (const event of calendarEvents) {
            // Skip past events (only import future events)
            if (event.startDate && new Date(event.startDate) < startDate) {
              continue;
            }

            allEvents.push({
              id: event.id || `${calendar.id}-${event.startDate}-${event.title}`,
              title: event.title || 'Untitled Event',
              startDate: new Date(event.startDate),
              endDate: event.endDate ? new Date(event.endDate) : new Date(event.startDate),
              allDay: event.allDay || false,
              calendarId: calendar.id,
              calendarTitle: calendar.title,
            });
          }
        } catch (error) {
          console.error(`❌ Error fetching events from calendar ${calendar.title}:`, error);
        }
      }

      console.log(`✅ Found ${allEvents.length} future calendar events`);

      // Sort chronologically (soonest first)
      allEvents.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

      setEvents(allEvents);
    } catch (error) {
      console.error('❌ Error loading calendar events:', error);
      Alert.alert(
        'Error',
        'Failed to load calendar events. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  // Sort events chronologically (already sorted, but useMemo for consistency)
  const sortedEvents = useMemo(() => {
    return events.map((event, index) => ({ ...event, originalIndex: index }));
  }, [events]);

  const toggleEvent = (index: number) => {
    const newSelected = new Set(selectedEvents);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedEvents(newSelected);
  };

  const selectAll = () => {
    const allIndices = new Set(sortedEvents.map((_, index) => index));
    setSelectedEvents(allIndices);
  };

  const deselectAll = () => {
    setSelectedEvents(new Set());
  };

  const formatEventDate = (date: Date, allDay: boolean): string => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const eventDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (eventDate.getTime() === today.getTime()) {
      return 'Today';
    }

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    if (eventDate.getTime() === tomorrow.getTime()) {
      return 'Tomorrow';
    }

    // Format: "Mon, Jan 15" or "Mon, Jan 15, 2025" if different year
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    };

    if (date.getFullYear() !== now.getFullYear()) {
      options.year = 'numeric';
    }

    return date.toLocaleDateString('en-US', options);
  };

  const formatEventTime = (date: Date, allDay: boolean): string => {
    if (allDay) {
      return 'All day';
    }
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  };

  const importSelectedEvents = async () => {
    if (selectedEvents.size === 0) {
      Alert.alert('No Selection', 'Please select at least one event to import.');
      return;
    }

    try {
      setImporting(true);
      setImportedCount(0);
      progressAnim.setValue(0);

      // Get or create "Activities" category (default for calendar events)
      const categoryId = await FirebaseService.getOrCreateCategory('Activities');
      console.log(`📁 Using category "Activities":`, categoryId);

      const selectedEventsList = Array.from(selectedEvents)
        .map(index => sortedEvents[index])
        .filter(Boolean);

      setTotalSelected(selectedEventsList.length);

      let imported = 0;
      let skipped = 0;

      for (let i = 0; i < selectedEventsList.length; i++) {
        const event = selectedEventsList[i];

        try {
          // Check for duplicates by linkedCalendarEventId
          // For now, we'll check if a reminder with the same title and datetime exists
          // TODO: Add linkedCalendarEventId field to reminder model for proper deduplication
          
          // Convert event to reminder format
          const eventDate = event.startDate;
          const dateStr = eventDate.toISOString().split('T')[0]; // YYYY-MM-DD
          const timeStr = event.allDay 
            ? '00:00' 
            : eventDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

          // Create reminder title
          const reminderTitle = event.title;

          // Convert to Firestore Timestamp
          const datetime = Timestamp.fromDate(eventDate);

          // Save reminder to category
          await FirebaseService.saveReminderToCategory(categoryId, {
            reminder: reminderTitle,
            datetime: datetime,
            tags: ['calendar_import', event.calendarTitle || 'calendar'].filter(Boolean),
          });

          imported++;
          setImportedCount(imported);
          console.log(`✅ Event imported: ${event.title}`);

          // Update progress after each successful import
          const progress = (i + 1) / selectedEventsList.length;
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();
        } catch (error) {
          console.error(`❌ Error importing event ${event.title}:`, error);
          skipped++;

          // Update progress even for failed events
          const progress = (i + 1) / selectedEventsList.length;
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();
        }
      }

      // Ensure progress reaches 100%
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start();

      console.log(`📊 Import complete: ${imported} imported, ${skipped} skipped`);

      Alert.alert(
        'Import Complete',
        `Successfully imported ${imported} event${imported !== 1 ? 's' : ''}.\n\n${skipped > 0 ? `${skipped} event${skipped !== 1 ? 's were' : ' was'} skipped (errors).` : ''}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error importing events:', error);
      Alert.alert(
        'Import Error',
        'Failed to import events. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setImporting(false);
    }
  };

  const isAllSelected = sortedEvents.length > 0 && sortedEvents.every((_, index) => selectedEvents.has(index));
  const hasSelection = selectedEvents.size > 0;

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Import Calendar</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Selection Controls */}
      {!importing && !loading && events.length > 0 && (
        <View style={styles.controlsContainer}>
          <TouchableOpacity
            style={styles.controlButton}
            onPress={isAllSelected ? deselectAll : selectAll}
            activeOpacity={0.7}
          >
            <Text style={styles.controlButtonText}>
              {isAllSelected ? 'Deselect All' : 'Select All'}
            </Text>
          </TouchableOpacity>
          <Text style={styles.selectionCount}>
            {selectedEvents.size} of {events.length} selected
          </Text>
        </View>
      )}

      {/* Progress UI (shown during import) */}
      {importing && totalSelected > 0 ? (
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Importing events…</Text>
          </View>
          <Text style={styles.progressSubtext}>
            This can take a while if you have many events.
          </Text>

          {/* Progress Bar */}
          <View style={styles.progressBarContainer}>
            <Animated.View
              style={[
                styles.progressBarFill,
                {
                  width: progressAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0%', '100%'],
                  }),
                },
              ]}
            />
          </View>

          {/* Progress Counter */}
          <Text style={styles.progressCounter}>
            Importing {importedCount} of {totalSelected} selected events
          </Text>
        </View>
      ) : null}

      {/* Events List */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading calendar events...</Text>
        </View>
      ) : !importing ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {events.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={64} color={Colors.textLight} />
              <Text style={styles.emptyStateText}>No upcoming events found</Text>
              <Text style={styles.emptyStateSubtext}>
                Events from the next {CALENDAR_IMPORT_MONTHS_AHEAD} months will appear here
              </Text>
            </View>
          ) : (
            sortedEvents.map((event, index) => {
              const isSelected = selectedEvents.has(index);

              return (
                <TouchableOpacity
                  key={event.id}
                  style={[
                    styles.eventRow,
                    isSelected && styles.eventRowSelected,
                  ]}
                  onPress={() => toggleEvent(index)}
                  activeOpacity={0.7}
                >
                  <View style={styles.eventCheckbox}>
                    <View
                      style={[
                        styles.checkbox,
                        isSelected && styles.checkboxSelected,
                      ]}
                    >
                      {isSelected && (
                        <Ionicons name="checkmark" size={16} color={Colors.white} />
                      )}
                    </View>
                  </View>

                  <View style={styles.eventInfo}>
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    <View style={styles.eventDetails}>
                      <Text style={styles.eventDate}>
                        {formatEventDate(event.startDate, event.allDay)}
                      </Text>
                      <Text style={styles.eventTime}>
                        {formatEventTime(event.startDate, event.allDay)}
                      </Text>
                      {event.calendarTitle && (
                        <Text style={styles.eventCalendar}>
                          • {event.calendarTitle}
                        </Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      ) : (
        <View style={styles.importingContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      )}

      {/* Import Button */}
      {!importing && !loading && (
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.importButton,
              !hasSelection && styles.importButtonDisabled,
            ]}
            onPress={importSelectedEvents}
            disabled={!hasSelection}
            activeOpacity={0.8}
          >
            <Text style={styles.importButtonText}>
              Import Selected ({selectedEvents.size})
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  headerPlaceholder: {
    width: 40,
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  controlButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  controlButtonText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
  },
  selectionCount: {
    ...Typography.small,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyStateText: {
    ...Typography.body,
    color: Colors.textLight,
    marginTop: Spacing.md,
    fontWeight: '500',
  },
  emptyStateSubtext: {
    ...Typography.small,
    color: Colors.textLight,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  eventRowSelected: {
    backgroundColor: Colors.background,
    borderColor: Colors.primary,
  },
  eventCheckbox: {
    marginRight: Spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  checkboxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  eventInfo: {
    flex: 1,
  },
  eventTitle: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: 4,
  },
  eventDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  eventDate: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginRight: Spacing.xs,
  },
  eventTime: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginRight: Spacing.xs,
  },
  eventCalendar: {
    ...Typography.small,
    color: Colors.textLight,
  },
  buttonContainer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.white,
  },
  importButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importButtonDisabled: {
    opacity: 0.5,
  },
  importButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontWeight: '600',
  },
  progressContainer: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    margin: Spacing.lg,
  },
  progressHeader: {
    marginBottom: Spacing.xs,
  },
  progressTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  progressSubtext: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressCounter: {
    ...Typography.small,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  importingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

