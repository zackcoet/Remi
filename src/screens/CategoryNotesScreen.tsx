import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet, SafeAreaView, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRoute, useNavigation } from "@react-navigation/native";
import { Colors, Spacing, BorderRadius, Typography } from "../constants/colors";

interface CategoryNotesScreenParams {
  category: {
    id: string;
    name: string;
    color: string;
  };
}

export default function CategoryNotesScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { category } = route.params as CategoryNotesScreenParams;

  const [notes, setNotes] = useState<string[]>([]);
  const [newNote, setNewNote] = useState("");

  const addNote = () => {
    if (newNote.trim().length > 0) {
      setNotes((prev) => [newNote.trim(), ...prev]);
      setNewNote("");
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
        <Text style={styles.headerTitle}>{category.name} Notes</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Input Container */}
      <View style={styles.inputContainer}>
        <TextInput
          placeholder="Write a new note..."
          placeholderTextColor={Colors.textLight}
          value={newNote}
          onChangeText={setNewNote}
          style={styles.input}
          multiline
          textAlignVertical="top"
        />
        <TouchableOpacity 
          style={[styles.addButton, { backgroundColor: category.color || Colors.primary }]} 
          onPress={addNote}
          disabled={!newNote.trim()}
        >
          <Ionicons name="add-circle" size={32} color={Colors.white} />
        </TouchableOpacity>
      </View>

      {/* Notes List */}
      {notes.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="document-text-outline" size={64} color={Colors.textLight} />
          <Text style={styles.emptyTitle}>No Notes Yet</Text>
          <Text style={styles.emptySubtitle}>
            Start writing your first note above
          </Text>
        </View>
      ) : (
        <ScrollView style={styles.notesList} showsVerticalScrollIndicator={false}>
          {notes.map((note, index) => (
            <View key={index} style={[styles.noteCard, { borderLeftColor: category.color || Colors.primary }]}>
              <Text style={styles.noteText}>{note}</Text>
            </View>
          ))}
        </ScrollView>
      )}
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
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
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
  headerSpacer: {
    width: 40,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingHorizontal: 24,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    minHeight: 50,
    maxHeight: 100,
    ...Typography.body,
    color: Colors.textPrimary,
    backgroundColor: Colors.white,
  },
  addButton: {
    marginLeft: Spacing.md,
    borderRadius: BorderRadius.round,
    padding: Spacing.xs,
  },
  notesList: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: Spacing.md,
  },
  noteCard: {
    backgroundColor: Colors.white,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
    borderLeftWidth: 4,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  noteText: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 24,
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

