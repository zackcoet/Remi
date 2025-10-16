import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Note } from '../types';
import NoteCard from '../components/NoteCard';
import { useApp } from '../context/AppContext';

const NotesScreen = () => {
  const { notes, isLoading, deleteNote } = useApp();
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  useEffect(() => {
    let filtered = notes;

    if (searchQuery) {
      filtered = filtered.filter(note =>
        note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        note.summary.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (selectedTag) {
      filtered = filtered.filter(note =>
        note.tags.includes(selectedTag)
      );
    }

    setFilteredNotes(filtered);
  }, [notes, searchQuery, selectedTag]);

  const getAllTags = () => {
    const allTags = notes.flatMap(note => note.tags);
    return Array.from(new Set(allTags));
  };

  const handleNotePress = (note: Note) => {
    // TODO: Navigate to note detail screen
    console.log('Note pressed:', note.id);
  };

  const handleNoteDelete = (noteId: string) => {
    deleteNote(noteId);
  };

  const renderNote = ({ item }: { item: Note }) => (
    <NoteCard
      note={item}
      onPress={handleNotePress}
      onDelete={handleNoteDelete}
    />
  );

  const renderTag = (tag: string) => (
    <TouchableOpacity
      key={tag}
      style={[
        styles.tag,
        selectedTag === tag && styles.selectedTag
      ]}
      onPress={() => setSelectedTag(selectedTag === tag ? null : tag)}
    >
      <Text style={[
        styles.tagText,
        selectedTag === tag && styles.selectedTagText
      ]}>
        {tag}
      </Text>
    </TouchableOpacity>
  );

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading your notes...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={Colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search notes..."
          placeholderTextColor={Colors.textLight}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')}>
            <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Tags Filter */}
      {getAllTags().length > 0 && (
        <View style={styles.tagsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tagsScrollContent}
          >
            <TouchableOpacity
              style={[
                styles.tag,
                selectedTag === null && styles.selectedTag
              ]}
              onPress={() => setSelectedTag(null)}
            >
              <Text style={[
                styles.tagText,
                selectedTag === null && styles.selectedTagText
              ]}>
                All
              </Text>
            </TouchableOpacity>
            {getAllTags().map(renderTag)}
          </ScrollView>
        </View>
      )}

      {/* Notes List */}
      {filteredNotes.length > 0 ? (
        <FlatList
          data={filteredNotes}
          renderItem={renderNote}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      ) : (
        <View style={styles.emptyState}>
          <Ionicons name="search-outline" size={48} color={Colors.textLight} />
          <Text style={styles.emptyStateText}>
            {searchQuery || selectedTag ? 'No notes found' : 'No notes yet'}
          </Text>
          <Text style={styles.emptyStateSubtext}>
            {searchQuery || selectedTag 
              ? 'Try adjusting your search or filter'
              : 'Start capturing your thoughts to see them here'
            }
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.background,
  },
  loadingText: {
    ...Typography.body,
    color: Colors.textSecondary,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    marginHorizontal: Spacing.lg,
    marginVertical: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.lg,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    marginLeft: Spacing.sm,
    ...Typography.body,
    color: Colors.textPrimary,
  },
  tagsContainer: {
    marginBottom: Spacing.md,
  },
  tagsScrollContent: {
    paddingHorizontal: Spacing.lg,
  },
  tag: {
    backgroundColor: Colors.tagBackground,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.round,
    marginRight: Spacing.sm,
  },
  selectedTag: {
    backgroundColor: Colors.primary,
  },
  tagText: {
    ...Typography.caption,
    color: Colors.tagText,
    fontWeight: '500',
  },
  selectedTagText: {
    color: Colors.white,
  },
  listContainer: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  emptyStateText: {
    ...Typography.h3,
    color: Colors.textSecondary,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  emptyStateSubtext: {
    ...Typography.body,
    color: Colors.textLight,
    textAlign: 'center',
  },
});

export default NotesScreen;
