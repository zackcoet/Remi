import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { FirebaseService } from '../services/firebaseService';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

interface EditProfileScreenParams {
  profileId: string;
  categoryId: string;
  entity: string;
  sections: Record<string, Array<{content: string, createdAt: number}>>;
  categoryName?: string;
  categoryColor?: string;
}

export default function EditProfileScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const params = (route.params as EditProfileScreenParams) || {};
  const { profileId, categoryId, entity, sections: initialSections, categoryName, categoryColor } = params;

  const [sections, setSections] = useState<Record<string, Array<{content: string, createdAt: number}>>>(initialSections || {});
  const [loading, setLoading] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null); // Track which entry/section is being deleted

  console.log("✏️ Editing profile:", entity);
  console.log("   - Profile ID:", profileId);
  console.log("   - Category ID:", categoryId);
  console.log("   - Sections:", Object.keys(sections || {}));

  // Load initial data
  useEffect(() => {
    loadProfileData();
  }, [profileId, categoryId]);

  // Refresh sections when screen comes into focus (e.g., returning from EditEntry)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      loadProfileData();
    });
    return unsubscribe;
  }, [navigation, profileId, categoryId]);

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

  const handleDeleteEntry = (sectionName: string, entryIndex: number) => {
    Alert.alert(
      'Delete Entry?',
      'Are you sure you want to delete this entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(`${sectionName}-${entryIndex}`);
              await FirebaseService.deleteProfileEntry(
                categoryId,
                profileId,
                sectionName,
                entryIndex
              );
              // Reload profile data
              await loadProfileData();
            } catch (error) {
              console.error('❌ Error deleting entry:', error);
              Alert.alert('Error', 'Failed to delete entry. Please try again.');
            } finally {
              setDeleting(null);
            }
          },
        },
      ]
    );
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
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Profile Content */}
      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {sections && Object.keys(sections).length > 0 ? (
          Object.entries(sections).map(([sectionName, entries]) => (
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
                  <View key={index} style={styles.entryContainer}>
                    <View style={styles.entryContent}>
                      <Text style={styles.entryText}>{entry.content}</Text>
                      <Text style={styles.entryDate}>
                        {formatDate(entry.createdAt)}
                      </Text>
                    </View>
                    <View style={styles.entryActions}>
                      <TouchableOpacity
                        style={styles.editButton}
                        onPress={() => handleEditEntry(sectionName, index, entry.content)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        disabled={deleting === `${sectionName}-${index}`}
                      >
                        <Ionicons name="create-outline" size={20} color={Colors.textSecondary} />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.deleteButton}
                        onPress={() => handleDeleteEntry(sectionName, index)}
                        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                        disabled={deleting === `${sectionName}-${index}`}
                      >
                        {deleting === `${sectionName}-${index}` ? (
                          <ActivityIndicator size="small" color={Colors.error} />
                        ) : (
                          <Ionicons name="trash-outline" size={18} color={Colors.error} />
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={styles.emptySection}>No entries in this section</Text>
              )}
            </View>
          ))
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="document-text-outline" size={64} color={Colors.textLight} />
            <Text style={styles.emptyTitle}>No Sections Yet</Text>
            <Text style={styles.emptySubtitle}>
              Add content to create sections
            </Text>
          </View>
        )}
      </ScrollView>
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
  headerPlaceholder: {
    width: 40,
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
    marginLeft: Spacing.sm,
  },
  entryContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
  },
  entryContent: {
    flex: 1,
    marginRight: Spacing.sm,
  },
  entryActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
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
  editButton: {
    padding: Spacing.xs,
    marginTop: 2,
  },
  deleteButton: {
    padding: Spacing.xs,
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
  emptySection: {
    ...Typography.body,
    color: Colors.textLight,
    fontStyle: 'italic',
    paddingLeft: Spacing.sm,
  },
});

