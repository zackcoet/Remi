import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation } from "@react-navigation/native";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";

interface CategoryNotesScreenParams {
  category: {
    id?: string;
    name: string;
    color: string;
  };
}

type MemoryItem = {
  id: string;
  title: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
  isProfile?: boolean;
  sections?: Record<string, Array<{content: string, createdAt: number, pinned?: boolean}>>;
  entity?: string;
};

export default function CategoryNotesScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const params = (route.params as CategoryNotesScreenParams) || {};
  const category = params.category || { name: "Uncategorized", color: Colors.primary };
  const [categoryNotes, setCategoryNotes] = useState<MemoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedProfiles, setExpandedProfiles] = useState<Set<string>>(new Set());

  const loadMemoriesFromFirestore = async () => {
    try {
      setLoading(true);
      console.log('📖 CategoryNotes: Loading memories for category:', category.name);
      
      // Get category ID from params or find by name
      let categoryId = category.id;
      
      if (!categoryId) {
        console.log('📖 CategoryNotes: Category ID not provided, searching by name...');
        // Find category by name
        const categoriesRef = collection(db, 'categories');
        const categoriesSnapshot = await getDocs(categoriesRef);
        const foundCategory = categoriesSnapshot.docs.find(
          doc => doc.data().name === category.name
        );
        if (foundCategory) {
          categoryId = foundCategory.id;
          console.log('✅ CategoryNotes: Found category ID:', categoryId);
        } else {
          console.log('❌ CategoryNotes: Category not found:', category.name);
          setCategoryNotes([]);
          return;
        }
      }

      // Load memories from nested structure
      const memoriesPath = `categories/${categoryId}/memories`;
      console.log('📖 CategoryNotes: Loading from path:', memoriesPath);
      const memoriesRef = collection(db, 'categories', categoryId, 'memories');
      const memoriesSnapshot = await getDocs(memoriesRef);
      
      console.log('📖 CategoryNotes: Found', memoriesSnapshot.docs.length, 'memory documents');
      
      const loadedMemories: MemoryItem[] = [];
      memoriesSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        console.log('📖 CategoryNotes: Memory doc:', doc.id, data);
        
        // Check if this is a profile
        const isProfile = data.isProfile === true;
        
        if (isProfile) {
          // TEMPORARY LOG: Rendering profile
          console.log("📖 Rendering profile:", data.title || data.entity, data.sections);
        }
        
        // Use title and content from memory data
        const title = data.title || data.entity || 'Untitled';
        const content = data.content || '';
        
        loadedMemories.push({
          id: doc.id,
          title: title,
          content: content,
          createdAt: data.createdAt?.toDate() || new Date(),
          updatedAt: data.updatedAt?.toDate() || data.createdAt?.toDate() || new Date(),
          isProfile: isProfile,
          sections: data.sections || undefined,
          entity: data.entity || undefined,
        });
      });

      // Sort by createdAt (most recent first)
      loadedMemories.sort((a, b) => {
        return b.createdAt.getTime() - a.createdAt.getTime();
      });

      console.log('✅ CategoryNotes: Loaded', loadedMemories.length, 'memories');
      setCategoryNotes(loadedMemories);
    } catch (error) {
      console.error('❌ CategoryNotes: Error loading memories:', error);
      setCategoryNotes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMemoriesFromFirestore();
  }, [category.id, category.name]);

  useEffect(() => {
    // Refresh when screen comes into focus
    const unsubscribe = navigation.addListener('focus', () => {
      loadMemoriesFromFirestore();
    });
    return unsubscribe;
  }, [navigation, category.id, category.name]);

  const handleNotePress = (memory: MemoryItem) => {
    // Navigate to edit/view memory screen
    navigation.navigate('EditMemory' as never, { 
      memory,
      category: category?.name || "Uncategorized",
      categoryId: category?.id,
      categoryColor: category?.color || Colors.primary 
    } as never);
  };

  const toggleProfileExpansion = (profileId: string) => {
    setExpandedProfiles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(profileId)) {
        newSet.delete(profileId);
      } else {
        newSet.add(profileId);
      }
      return newSet;
    });
  };

  const handleProfilePress = (memory: MemoryItem) => {
    // Get category ID
    let categoryId = category.id;
    if (!categoryId) {
      // Category ID should be available, but handle fallback
      console.warn('Category ID not available for profile navigation');
      return;
    }
    
    console.log("✏️ Editing profile:", memory.entity || memory.title);
    navigation.navigate('EditProfile' as never, {
      profileId: memory.id,
      categoryId: categoryId,
      entity: memory.entity || memory.title,
      sections: memory.sections || {},
      categoryName: category?.name || "Uncategorized",
      categoryColor: category?.color || Colors.primary
    } as never);
  };

  const handleAddNote = () => {
    navigation.navigate('EditMemory' as never, { 
      category: category?.name || "Uncategorized", 
      categoryColor: category?.color || Colors.primary 
    } as never);
  };

  const handleDeleteCategory = async () => {
    // Show confirmation alert
    Alert.alert(
      "Delete Category?",
      "Are you sure you want to delete this category and all of its memories?",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              // Get category ID
              let categoryId = category.id;
              
              if (!categoryId) {
                // Find category by name if ID not provided
                const categoriesRef = collection(db, 'categories');
                const categoriesSnapshot = await getDocs(categoriesRef);
                const foundCategory = categoriesSnapshot.docs.find(
                  doc => doc.data().name === category.name
                );
                if (foundCategory) {
                  categoryId = foundCategory.id;
                } else {
                  console.error('❌ CategoryNotes: Cannot delete - category not found');
                  Alert.alert("Error", "Category not found");
                  return;
                }
              }

              console.log('🗑️ CategoryNotes: Deleting category:', categoryId);

              // Delete all memories in the subcollection first
              const memoriesRef = collection(db, 'categories', categoryId, 'memories');
              const memoriesSnapshot = await getDocs(memoriesRef);
              
              console.log('🗑️ CategoryNotes: Found', memoriesSnapshot.docs.length, 'memories to delete');
              
              // Delete each memory document
              const deletePromises = memoriesSnapshot.docs.map(memoryDoc => 
                deleteDoc(doc(db, 'categories', categoryId, 'memories', memoryDoc.id))
              );
              
              await Promise.all(deletePromises);
              console.log('✅ CategoryNotes: Deleted all memories');

              // Delete the category document
              const categoryRef = doc(db, 'categories', categoryId);
              await deleteDoc(categoryRef);
              console.log('✅ CategoryNotes: Deleted category document');

              // Navigate back to Memories screen
              navigation.goBack();
            } catch (error) {
              console.error('❌ CategoryNotes: Error deleting category:', error);
              Alert.alert("Error", "Failed to delete category. Please try again.");
            }
          }
        }
      ]
    );
  };

  const getPreviewText = (memory: MemoryItem): string => {
    // If this is a profile, render sections summary
    if (memory.isProfile && memory.sections) {
      const sectionNames = Object.keys(memory.sections);
      if (sectionNames.length > 0) {
        const firstSection = sectionNames[0];
        const entries = memory.sections[firstSection];
        if (entries && entries.length > 0) {
          const firstEntry = entries[0];
          const sectionTitle = firstSection.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          return `${sectionTitle}: ${firstEntry.content}`;
        }
      }
      return 'Profile with sections';
    }
    
    // Regular memory preview
    if (memory.content) {
      const firstLine = memory.content.split('\n')[0];
      return firstLine.length > 80 ? firstLine.substring(0, 80) + '...' : firstLine;
    }
    return '';
  };
  
  const capitalizeSectionName = (sectionName: string): string => {
    return sectionName
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatDate = (date: Date): string => {
    const now = new Date();
    const noteDate = new Date(date);
    const diffInMs = now.getTime() - noteDate.getTime();
    const diffInDays = Math.floor(diffInMs / (1000 * 60 * 60 * 24));

    if (diffInDays === 0) {
      return 'Today';
    } else if (diffInDays === 1) {
      return 'Yesterday';
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`;
    } else {
      return noteDate.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric', 
        year: noteDate.getFullYear() !== now.getFullYear() ? 'numeric' : undefined 
      });
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{category?.name || "Uncategorized"}</Text>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerIconButton}
            onPress={handleAddNote}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="create-outline" size={28} color={Colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.headerIconButton, { marginLeft: Spacing.sm }]}
            onPress={handleDeleteCategory}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="trash-outline" size={24} color={Colors.error} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Notes List */}
      {loading ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Loading memories...</Text>
        </View>
      ) : categoryNotes.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={64} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No Memories Yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button to create your first memory
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.notesList} showsVerticalScrollIndicator={false}>
          {categoryNotes.map((memory) => {
            // Render profile with sections
            if (memory.isProfile && memory.sections) {
              const isExpanded = expandedProfiles.has(memory.id);
              const sectionCount = Object.keys(memory.sections).length;
              const totalEntries = Object.values(memory.sections).reduce(
                (sum, entries) => sum + (Array.isArray(entries) ? entries.length : 0),
                0
              );

              return (
                <View key={memory.id} style={styles.profileItem}>
                  <TouchableOpacity
                    style={styles.profileHeader}
                    onPress={() => toggleProfileExpansion(memory.id)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.profileHeaderContent}>
                      <Text style={styles.profileTitle}>
                        {memory.title || memory.entity || 'Untitled'}
                      </Text>
                      {sectionCount > 0 && (
                        <Text style={styles.profileSubtitle}>
                          {sectionCount} {sectionCount === 1 ? 'section' : 'sections'} • {totalEntries} {totalEntries === 1 ? 'entry' : 'entries'}
                        </Text>
                      )}
                    </View>
                    <Ionicons 
                      name={isExpanded ? "chevron-up" : "chevron-down"} 
                      size={20} 
                      color={Colors.textSecondary} 
                    />
                  </TouchableOpacity>
                  
                  {isExpanded && (
                    <View style={styles.profileContent}>
                      {Object.entries(memory.sections).map(([sectionName, entries]) => (
                        <View key={sectionName} style={styles.sectionContainer}>
                          <Text style={styles.sectionTitle}>
                            {capitalizeSectionName(sectionName)}
                          </Text>
                          {Array.isArray(entries) && entries.map((entry, index) => (
                            <View key={index} style={styles.entryContainer}>
                              <Text style={styles.bullet}>•</Text>
                              <Text style={styles.entryContent}>{entry.content}</Text>
                            </View>
                          ))}
                        </View>
                      ))}
                      <TouchableOpacity
                        style={styles.viewFullButton}
                        onPress={() => handleProfilePress(memory)}
                        activeOpacity={0.7}
                      >
                        <Text style={styles.viewFullButtonText}>View Full Profile</Text>
                        <Ionicons name="chevron-forward" size={16} color={Colors.primary} />
                      </TouchableOpacity>
                    </View>
                  )}
                  
                  <Text style={styles.noteDate}>
                    {formatDate(memory.updatedAt)}
                  </Text>
                </View>
              );
            }
            
            // Render regular memory
            return (
              <TouchableOpacity
                key={memory.id}
                style={styles.noteItem}
                onPress={() => handleNotePress(memory)}
                activeOpacity={0.7}
              >
                <View style={styles.noteContent}>
                  <Text style={styles.noteTitle} numberOfLines={1}>
                    {memory.title || 'Untitled'}
                  </Text>
                  <Text style={styles.notePreview} numberOfLines={2}>
                    {getPreviewText(memory) || 'No content'}
                  </Text>
                  <Text style={styles.noteDate}>
                    {formatDate(memory.updatedAt)}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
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
    marginHorizontal: Spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerIconButton: {
    padding: Spacing.xs,
  },
  notesList: {
    flex: 1,
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  noteContent: {
    flex: 1,
    marginRight: Spacing.md,
  },
  noteTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  notePreview: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.xs,
  },
  noteDate: {
    ...Typography.small,
    color: Colors.textLight,
    fontSize: 13,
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
  profileItem: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.white,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.xs,
  },
  profileHeaderContent: {
    flex: 1,
    marginRight: Spacing.md,
  },
  profileTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
    marginBottom: Spacing.xs,
  },
  profileSubtitle: {
    ...Typography.small,
    color: Colors.textSecondary,
    fontSize: 12,
  },
  profileContent: {
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  viewFullButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    gap: Spacing.xs,
  },
  viewFullButtonText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
  },
  sectionContainer: {
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
    marginTop: Spacing.sm,
  },
  entryContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.xs,
    paddingLeft: Spacing.sm,
  },
  bullet: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginRight: Spacing.xs,
    marginTop: 2,
  },
  entryContent: {
    ...Typography.body,
    color: Colors.textSecondary,
    flex: 1,
    lineHeight: 20,
  },
});


