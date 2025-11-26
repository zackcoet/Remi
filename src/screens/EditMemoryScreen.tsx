import React, { useState, useEffect } from "react";
import { View, TextInput, StyleSheet, TouchableOpacity, Text, Alert, SafeAreaView, ScrollView } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useApp } from "../context/AppContext";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";
import { Note } from "../types";
import { StorageService } from "../services/storageService";
import { doc, deleteDoc } from "firebase/firestore";
import { db } from "../config/firebaseConfig";

interface EditMemoryScreenParams {
  note?: Note;
  memory?: {
    id: string;
    title: string;
    content: string;
    createdAt: Date;
    updatedAt: Date;
  };
  category?: string;
  categoryId?: string;
  categoryColor?: string;
}

const EditMemoryScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const params = (route.params as EditMemoryScreenParams) || {};
  const existingNote = params.note;
  const existingMemory = params.memory;
  const categoryParam = params.category || "Uncategorized";
  const categoryId = params.categoryId;
  const categoryColor = params.categoryColor;
  const { updateNote, deleteNote, addNote, refreshNotes } = useApp();

  // Use memory data if available, otherwise fall back to note
  const [title, setTitle] = useState(existingMemory?.title || existingNote?.title || "");
  const [content, setContent] = useState(existingMemory?.content || existingNote?.content || "");
  const [isPinned, setIsPinned] = useState(existingNote?.pinned || false);
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    if (existingMemory) {
      setTitle(existingMemory.title || "");
      setContent(existingMemory.content || "");
    } else if (existingNote) {
      setTitle(existingNote.title || "");
      setContent(existingNote.content || "");
      setIsPinned(existingNote.pinned || false);
    }
  }, [existingMemory, existingNote]);

  useEffect(() => {
    const hasTitleChange = existingNote?.title !== title;
    const hasContentChange = existingNote?.content !== content;
    const hasPinChange = existingNote?.pinned !== isPinned;
    setHasChanges(hasTitleChange || hasContentChange || hasPinChange);
  }, [title, content, isPinned, existingNote]);

  const togglePin = () => {
    setIsPinned(!isPinned);
  };

  const handleBack = () => {
    // Auto-save new notes when going back (only for local notes, not Firestore memories)
    if (!existingNote && !existingMemory && (title.trim() || content.trim())) {
      handleSave();
    } else {
      navigation.goBack();
    }
  };

  const handleSave = async () => {
    try {
      if (!title.trim() && !content.trim()) {
        Alert.alert("Empty Note", "Please add some content before saving.");
        return;
      }

      const trimmedTitle = title.trim() || "Untitled";
      const trimmedContent = content.trim();
      const noteCategory = existingNote?.category || categoryParam || "Uncategorized";

      let savedNote: Note;

      if (existingNote) {
        // Update existing note
        savedNote = {
          ...existingNote,
          title: trimmedTitle,
          content: trimmedContent,
          summary: trimmedContent.substring(0, 100) || trimmedTitle,
          category: noteCategory,
          pinned: isPinned,
          updatedAt: new Date(),
        };
        await updateNote(savedNote);
      } else {
        // Create new note directly with user's title and content
        savedNote = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          title: trimmedTitle,
          content: trimmedContent,
          summary: trimmedContent.substring(0, 100) || trimmedTitle,
          tags: [],
          category: noteCategory,
          pinned: isPinned,
          createdAt: new Date(),
          updatedAt: new Date(),
          isVoiceNote: false,
        };
        
        // Save directly to storage and refresh context
        await StorageService.addNote(savedNote);
        await refreshNotes(); // Refresh notes from storage to update context
      }

      // ✅ Haptic feedback for save confirmation
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      // ✅ Merge data into existing CategoryNotes screen without reopening it (only if we came from CategoryNotes)
      if (categoryParam) {
        navigation.navigate({
          name: "CategoryNotes",
          params: { savedNote },
          merge: true,
        } as never);

        // ✅ Go back to category after saving (like Apple Notes)
        setTimeout(() => {
          navigation.goBack();
        }, 200);
      } else {
        // ✅ Properly return to previous screen if not from CategoryNotes
        navigation.goBack();
      }
    } catch (error) {
      console.error("Error saving note:", error);
      Alert.alert("Error", "Failed to save note. Please try again.");
    }
  };

  const handleDelete = () => {
    // If it's a new note/memory, just go back
    if (!existingNote && !existingMemory) {
      navigation.goBack();
      return;
    }

    Alert.alert(
      "Delete Note?",
      "This note will be permanently deleted.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              // Delete from Firestore if it's a memory
              if (existingMemory && categoryId) {
                console.log("🗑️ Deleting memory from Firestore:", categoryId, existingMemory.id);
                const memoryRef = doc(db, "categories", categoryId, "memories", existingMemory.id);
                await deleteDoc(memoryRef);
                console.log("✅ Memory deleted from Firestore");
                
                // Navigate back and refresh
                navigation.goBack();
                // Trigger refresh in CategoryNotesScreen via focus listener
                return;
              }
              
              // Fallback: delete from local storage if it's a note
              if (existingNote) {
                await deleteNote(existingNote.id);
              }
              
              navigation.goBack();
            } catch (error) {
              console.error("Error deleting note:", error);
              Alert.alert("Error", "Failed to delete note. Please try again.");
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
          <Ionicons name="chevron-back" size={26} color={Colors.primary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Note</Text>
        <View style={styles.headerRight}>
          <View style={styles.iconRow}>
            <TouchableOpacity
              onPress={togglePin}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              style={styles.pinButton}
            >
              <Ionicons 
                name={isPinned ? "pin" : "pin-outline"} 
                size={24} 
                color={isPinned ? Colors.primary : Colors.textSecondary} 
              />
            </TouchableOpacity>
            {(existingNote || existingMemory) && (
              <TouchableOpacity
                onPress={handleDelete}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.deleteButton}
              >
                <Ionicons name="trash-outline" size={24} color="#E53935" />
              </TouchableOpacity>
            )}
          </View>
          {existingNote && (
            <TouchableOpacity
              onPress={handleSave}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              disabled={!hasChanges}
              style={[styles.saveButton, !hasChanges && styles.saveButtonDisabled]}
            >
              <Text style={[styles.saveButtonText, !hasChanges && styles.saveButtonTextDisabled]}>
                Save
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        <TextInput
          style={styles.titleInput}
          placeholder="Title"
          placeholderTextColor={Colors.textLight}
          value={title}
          onChangeText={setTitle}
          multiline
          maxLength={200}
        />
        <TextInput
          style={styles.contentInput}
          placeholder="Start writing..."
          placeholderTextColor={Colors.textLight}
          value={content}
          onChangeText={setContent}
          multiline
          textAlignVertical="top"
        />
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: "600",
    flex: 1,
    textAlign: "center",
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
  },
  iconRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  pinButton: {
    padding: Spacing.xs,
  },
  deleteButton: {
    padding: Spacing.xs,
    marginLeft: 16,
  },
  saveButton: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: "600",
  },
  saveButtonTextDisabled: {
    color: Colors.textLight,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  titleInput: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: "600",
    marginBottom: Spacing.md,
    minHeight: 40,
  },
  contentInput: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 24,
    minHeight: 200,
  },
});

export default EditMemoryScreen;

