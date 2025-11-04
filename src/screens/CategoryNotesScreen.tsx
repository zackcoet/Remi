import React, { useState, useEffect } from "react";
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { useApp } from "../context/AppContext";
import { Note } from "../types";

interface CategoryNotesScreenParams {
  category: {
    name: string;
    color: string;
  };
}

export default function CategoryNotesScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const params = (route.params as CategoryNotesScreenParams) || {};
  const category = params.category || { name: "Uncategorized", color: Colors.primary };
  const { notes, refreshNotes } = useApp();
  const [categoryNotes, setCategoryNotes] = useState<Note[]>([]);

  useEffect(() => {
    // Filter notes by category
    const categoryName = category?.name || "Uncategorized";
    const filtered = notes.filter(note => (note.category || "Uncategorized") === categoryName);
    // Sort by updatedAt (most recent first)
    const sorted = filtered.sort((a, b) => {
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    setCategoryNotes(sorted);
  }, [notes, category?.name]);

  useEffect(() => {
    // ✅ Handle saved note from EditMemoryScreen immediately
    if (route.params?.savedNote) {
      const savedNote = route.params.savedNote as Note;
      
      // Update local state immediately for instant feedback
      setCategoryNotes((prev) => {
        // Remove old note if it exists (for updates)
        const filtered = prev.filter((n) => n.id !== savedNote.id);
        // Add/update the saved note at the beginning (most recent first)
        return [savedNote, ...filtered].sort((a, b) => {
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        });
      });

      // Refresh from context to ensure consistency
      refreshNotes();
    }
  }, [route.params?.savedNote, refreshNotes]);

  useEffect(() => {
    // Refresh notes when screen comes into focus
    const unsubscribe = navigation.addListener('focus', () => {
      refreshNotes();
    });
    return unsubscribe;
  }, [navigation, refreshNotes]);

  const handleNotePress = (note: Note) => {
    navigation.navigate('EditMemory' as never, { 
      note, 
      category: category?.name || "Uncategorized", 
      categoryColor: category?.color || Colors.primary 
    } as never);
  };

  const handleAddNote = () => {
    navigation.navigate('EditMemory' as never, { 
      category: category?.name || "Uncategorized", 
      categoryColor: category?.color || Colors.primary 
    } as never);
  };

  const getPreviewText = (note: Note): string => {
    if (note.content) {
      const firstLine = note.content.split('\n')[0];
      return firstLine.length > 80 ? firstLine.substring(0, 80) + '...' : firstLine;
    }
    return note.summary || '';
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
        <TouchableOpacity
          style={styles.addButton}
          onPress={handleAddNote}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="create-outline" size={28} color={Colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Notes List */}
      {categoryNotes.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={64} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No Notes Yet</Text>
          <Text style={styles.emptySubtitle}>
            Tap the + button to create your first note
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.notesList} showsVerticalScrollIndicator={false}>
          {categoryNotes.map((note) => (
            <TouchableOpacity
              key={note.id}
              style={styles.noteItem}
              onPress={() => handleNotePress(note)}
              activeOpacity={0.7}
            >
              <View style={styles.noteContent}>
                <Text style={styles.noteTitle} numberOfLines={1}>
                  {note.title || 'Untitled'}
                </Text>
                <Text style={styles.notePreview} numberOfLines={2}>
                  {getPreviewText(note) || 'No content'}
                </Text>
                <Text style={styles.noteDate}>
                  {formatDate(note.updatedAt)}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
            </TouchableOpacity>
          ))}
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
  addButton: {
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
});

