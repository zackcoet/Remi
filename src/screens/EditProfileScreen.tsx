import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { FirebaseService } from '../services/firebaseService';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';
import { ContactsService } from '../services/contactsService';
import { Contact } from '../types';
import { normalizeEntityName } from '../utils/entityNormalization';
import AddSectionModal from './AddSectionModal';

interface EditProfileScreenParams {
  profileId: string;
  categoryId: string;
  entity: string;
  sections: Record<string, Array<{content: string, createdAt: number, pinned?: boolean}>>;
  categoryName?: string;
  categoryColor?: string;
}

export default function EditProfileScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const params = (route.params as EditProfileScreenParams) || {};
  const { profileId, categoryId, entity, sections: initialSections, categoryName, categoryColor } = params;

  const [sections, setSections] = useState<Record<string, Array<{content: string, createdAt: number, pinned?: boolean}>>>(initialSections || {});
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null); // Track which entry/section is being deleted
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);
  const [linkedContact, setLinkedContact] = useState<Contact | null>(null);
  const [showAllSections, setShowAllSections] = useState(false); // Toggle to show/hide raw sections

  console.log("✏️ Editing profile:", entity);
  console.log("   - Profile ID:", profileId);
  console.log("   - Category ID:", categoryId);
  console.log("   - Sections:", Object.keys(sections || {}));

  // Load initial data
  useEffect(() => {
    loadProfileData();
    loadLinkedContact();
  }, [profileId, categoryId, entity]);

  // Refresh sections when screen comes into focus (e.g., returning from EditEntry)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadProfileData();
      loadLinkedContact();
    });
    return unsubscribe;
  }, [navigation, profileId, categoryId, entity]);

  const loadProfileData = async () => {
    try {
      setLoading(true);
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (profileDoc.exists()) {
        const data = profileDoc.data();
        setSections(data.sections || {});
      }
    } catch (error) {
      console.error('❌ Error loading profile data:', error);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const loadLinkedContact = async () => {
    try {
      if (!entity) {
        setLinkedContact(null);
        return;
      }

      // Try to find contact by name match (safe fallback)
      const normalizedEntityName = normalizeEntityName(entity);
      if (!normalizedEntityName) {
        setLinkedContact(null);
        return;
      }

      const contact = await ContactsService.findContactByName(normalizedEntityName);
      setLinkedContact(contact);
    } catch (error) {
      console.error('❌ Error loading linked contact:', error);
      // Non-critical error, just don't show contact info
      setLinkedContact(null);
    }
  };

  const capitalizeSectionName = (sectionName: string): string => {
    return sectionName
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };

  const formatBirthday = (birthday: string): string => {
    try {
      // birthday is in YYYY-MM-DD format
      const date = new Date(birthday + 'T00:00:00'); // Add time to avoid timezone issues
      if (isNaN(date.getTime())) {
        return birthday; // Fallback to raw string if parsing fails
      }
      
      // Format as "March 12" or "March 12, 1990" if year is provided
      const year = date.getFullYear();
      const currentYear = new Date().getFullYear();
      
      if (year !== currentYear && year > 1900) {
        // Include year if it's not the current year and seems valid
        return date.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        });
      } else {
        // Just month and day
        return date.toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
        });
      }
    } catch (error) {
      console.warn('⚠️ Error formatting birthday:', error);
      return birthday; // Fallback to raw string
    }
  };

  const handleEditEntry = (sectionName: string, entryIndex: number, currentContent: string) => {
    // Navigate to EditEntryScreen
    navigation.navigate('EditEntry' as never, {
      profileId,
      categoryId,
      sectionName,
      entryIndex,
      currentContent,
      entity,
    } as never);
  };

  const handleDeleteSection = (sectionName: string) => {
    const sectionEntries = sections[sectionName] || [];
    const entryCount = sectionEntries.length;
    
    Alert.alert(
      'Delete Section?',
      `Are you sure you want to delete "${capitalizeSectionName(sectionName)}"? This will delete ${entryCount} ${entryCount === 1 ? 'entry' : 'entries'}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(sectionName);
              await FirebaseService.deleteProfileSection(
                categoryId,
                profileId,
                sectionName
              );
              // Reload profile data
              await loadProfileData();
            } catch (error) {
              console.error('❌ Error deleting section:', error);
              Alert.alert('Error', 'Failed to delete section. Please try again.');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
  };

  const handleAddSection = async (sectionName: string, initialContent: string) => {
    await FirebaseService.addProfileSection(
      categoryId,
      profileId,
      sectionName,
      initialContent
    );
    // Reload profile data to show new section
    await loadProfileData();
  };

  const handleTogglePin = async (sectionName: string, entryIndex: number, currentPinned: boolean) => {
    try {
      await FirebaseService.toggleEntryPin(
        categoryId,
        profileId,
        sectionName,
        entryIndex,
        !currentPinned
      );
      // Reload profile data to reflect pin change
      await loadProfileData();
    } catch (error) {
      console.error('❌ Error toggling pin:', error);
      Alert.alert('Error', 'Failed to update pin status. Please try again.');
    }
  };

  // Get all pinned entries across all sections (Signals)
  const getSignals = (): Array<{sectionName: string, entryIndex: number, entry: {content: string, createdAt: number, pinned?: boolean}}> => {
    const signals: Array<{sectionName: string, entryIndex: number, entry: {content: string, createdAt: number, pinned?: boolean}}> = [];
    
    Object.entries(sections).forEach(([sectionName, entries]) => {
      entries.forEach((entry, index) => {
        // Consider an entry a "signal" if it's pinned OR if it's from a high-confidence section (preferences, important_info)
        const isPinned = entry.pinned === true;
        const isHighConfidence = sectionName === 'preferences' || sectionName === 'important_info' || sectionName === 'important';
        
        if (isPinned || isHighConfidence) {
          signals.push({
            sectionName,
            entryIndex: index,
            entry,
          });
        }
      });
    });
    
    // Sort by createdAt (newest first)
    signals.sort((a, b) => b.entry.createdAt - a.entry.createdAt);
    
    return signals;
  };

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
        <Text style={styles.headerTitle}>{entity || 'Profile'}</Text>
        <TouchableOpacity
          style={styles.addSectionButton}
          onPress={() => setShowAddSectionModal(true)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="add-circle" size={28} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Profile Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Contact Info Section (if linked contact exists) */}
        {linkedContact && (
          (linkedContact.phone || linkedContact.email || linkedContact.birthday || 
           linkedContact.company || linkedContact.jobTitle || linkedContact.note) && (
            <View style={styles.contactInfoContainer}>
              <Text style={styles.contactInfoTitle}>Contact Info</Text>
              <View style={styles.contactInfoContent}>
                {linkedContact.birthday && (
                  <View style={styles.contactInfoRow}>
                    <Ionicons name="calendar-outline" size={18} color={Colors.textSecondary} style={styles.contactInfoIcon} />
                    <Text style={styles.contactInfoText}>
                      {formatBirthday(linkedContact.birthday)}
                    </Text>
                  </View>
                )}
                {linkedContact.phone && (
                  <View style={styles.contactInfoRow}>
                    <Ionicons name="call-outline" size={18} color={Colors.textSecondary} style={styles.contactInfoIcon} />
                    <Text style={styles.contactInfoText}>{linkedContact.phone}</Text>
                  </View>
                )}
                {linkedContact.email && (
                  <View style={styles.contactInfoRow}>
                    <Ionicons name="mail-outline" size={18} color={Colors.textSecondary} style={styles.contactInfoIcon} />
                    <Text style={styles.contactInfoText}>{linkedContact.email}</Text>
                  </View>
                )}
                {linkedContact.company && (
                  <View style={styles.contactInfoRow}>
                    <Ionicons name="business-outline" size={18} color={Colors.textSecondary} style={styles.contactInfoIcon} />
                    <Text style={styles.contactInfoText}>{linkedContact.company}</Text>
                  </View>
                )}
                {linkedContact.jobTitle && (
                  <View style={styles.contactInfoRow}>
                    <Ionicons name="briefcase-outline" size={18} color={Colors.textSecondary} style={styles.contactInfoIcon} />
                    <Text style={styles.contactInfoText}>{linkedContact.jobTitle}</Text>
                  </View>
                )}
                {linkedContact.note && (
                  <View style={styles.contactInfoRow}>
                    <Ionicons name="document-text-outline" size={18} color={Colors.textSecondary} style={styles.contactInfoIcon} />
                    <Text style={styles.contactInfoText} numberOfLines={3}>
                      {linkedContact.note}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )
        )}

        {/* Signals Section - Pinned and high-confidence entries */}
        {(() => {
          const signals = getSignals();
          if (signals.length > 0) {
            return (
              <View style={styles.signalsContainer}>
                <View style={styles.signalsHeader}>
                  <Ionicons name="flash-outline" size={20} color={Colors.primary} style={styles.signalsIcon} />
                  <Text style={styles.signalsTitle}>Signals</Text>
                </View>
                {signals.map(({ sectionName, entryIndex, entry }) => (
                  <TouchableOpacity
                    key={`${sectionName}-${entryIndex}`}
                    style={styles.signalEntry}
                    onPress={() => handleEditEntry(sectionName, entryIndex, entry.content)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.signalContent}>
                      <View style={styles.signalHeader}>
                        <Text style={styles.signalSectionLabel}>
                          {capitalizeSectionName(sectionName)}
                        </Text>
                        <TouchableOpacity
                          style={styles.pinButton}
                          onPress={(e) => {
                            e.stopPropagation();
                            handleTogglePin(sectionName, entryIndex, entry.pinned || false);
                          }}
                          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        >
                          <Ionicons 
                            name={entry.pinned ? "pin" : "pin-outline"} 
                            size={18} 
                            color={entry.pinned ? Colors.primary : Colors.textSecondary} 
                          />
                        </TouchableOpacity>
                      </View>
                      <Text style={styles.signalText}>{entry.content}</Text>
                      <Text style={styles.signalDate}>
                        {formatDate(entry.createdAt)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            );
          }
          return null;
        })()}

        {/* Raw Sections - Hidden by default */}
        {sections && Object.keys(sections).length > 0 ? (
          <>
            <TouchableOpacity
              style={styles.showAllToggle}
              onPress={() => setShowAllSections(!showAllSections)}
              activeOpacity={0.7}
            >
              <Text style={styles.showAllText}>
                {showAllSections ? 'Hide' : 'Show'} all sections
              </Text>
              <Ionicons 
                name={showAllSections ? "chevron-up" : "chevron-down"} 
                size={20} 
                color={Colors.textSecondary} 
              />
            </TouchableOpacity>

            {showAllSections && Object.entries(sections).map(([sectionName, entries]) => (
              <View key={sectionName} style={styles.sectionContainer}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>
                    {capitalizeSectionName(sectionName)}
                  </Text>
                  <TouchableOpacity
                    style={styles.deleteSectionButton}
                    onPress={() => handleDeleteSection(sectionName)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    disabled={deleting === sectionName}
                  >
                    {deleting === sectionName ? (
                      <ActivityIndicator size="small" color={Colors.error} />
                    ) : (
                      <Ionicons name="trash-outline" size={18} color={Colors.error} />
                    )}
                  </TouchableOpacity>
                </View>
                {Array.isArray(entries) && entries.length > 0 ? (
                  entries.map((entry, index) => (
                    <TouchableOpacity
                      key={index}
                      style={styles.entryContainer}
                      onPress={() => handleEditEntry(sectionName, index, entry.content)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.entryContent}>
                        <View style={styles.entryHeader}>
                          <Text style={styles.entryText}>{entry.content}</Text>
                          <TouchableOpacity
                            style={styles.pinButton}
                            onPress={(e) => {
                              e.stopPropagation();
                              handleTogglePin(sectionName, index, entry.pinned || false);
                            }}
                            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                          >
                            <Ionicons 
                              name={entry.pinned ? "pin" : "pin-outline"} 
                              size={18} 
                              color={entry.pinned ? Colors.primary : Colors.textSecondary} 
                            />
                          </TouchableOpacity>
                        </View>
                        <Text style={styles.entryDate}>
                          {formatDate(entry.createdAt)}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  ))
                ) : (
                  <Text style={styles.emptySection}>No entries in this section</Text>
                )}
              </View>
            ))}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>No Sections Yet</Text>
            <Text style={styles.emptySubtitle}>
              Tap + to add a section
            </Text>
          </View>
        )}
      </ScrollView>

      {/* Add Section Modal */}
      <AddSectionModal
        visible={showAddSectionModal}
        onClose={() => setShowAddSectionModal(false)}
        onSave={handleAddSection}
        existingSectionNames={Object.keys(sections)}
      />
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
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: Spacing.xs,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
  },
  addSectionButton: {
    padding: Spacing.xs,
  },
  content: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  sectionContainer: {
    marginBottom: Spacing.xl,
    paddingBottom: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    flex: 1,
  },
  deleteSectionButton: {
    padding: Spacing.xs,
  },
  entryContainer: {
    marginBottom: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
  },
  entryContent: {
    flex: 1,
  },
  entryText: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 22,
    marginBottom: Spacing.xs,
  },
  entryDate: {
    ...Typography.small,
    color: Colors.textLight,
    fontSize: 12,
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
  emptySection: {
    ...Typography.body,
    color: Colors.textLight,
    fontStyle: 'italic',
    paddingLeft: Spacing.sm,
  },
  contactInfoContainer: {
    marginBottom: Spacing.xl,
    paddingBottom: Spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  contactInfoTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.md,
  },
  contactInfoContent: {
    gap: Spacing.sm,
  },
  contactInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  contactInfoIcon: {
    marginRight: Spacing.sm,
  },
  contactInfoText: {
    ...Typography.body,
    color: Colors.textSecondary,
    flex: 1,
  },
  signalsContainer: {
    marginBottom: Spacing.xl,
    paddingBottom: Spacing.lg,
    borderBottomWidth: 2,
    borderBottomColor: Colors.primary + '30',
  },
  signalsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  signalsIcon: {
    marginRight: Spacing.sm,
  },
  signalsTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  signalEntry: {
    marginBottom: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.primary + '10',
    borderRadius: BorderRadius.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.primary,
  },
  signalContent: {
    flex: 1,
  },
  signalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  signalSectionLabel: {
    ...Typography.small,
    color: Colors.primary,
    fontWeight: '600',
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 0.5,
  },
  signalText: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 22,
    marginBottom: Spacing.xs,
    fontWeight: '500',
  },
  signalDate: {
    ...Typography.small,
    color: Colors.textLight,
    fontSize: 12,
  },
  showAllToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    marginBottom: Spacing.md,
    marginTop: Spacing.sm,
  },
  showAllText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
    marginRight: Spacing.xs,
  },
  entryHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  pinButton: {
    padding: Spacing.xs,
    marginLeft: Spacing.sm,
  },
});

