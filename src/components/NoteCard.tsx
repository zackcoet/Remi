import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Note } from '../types';

interface NoteCardProps {
  note: Note;
  onPress?: (note: Note) => void;
  onDelete?: (noteId: string) => void;
  isPinned?: boolean;
}

const NoteCard: React.FC<NoteCardProps> = ({ note, onPress, onDelete, isPinned = false }) => {
  const formatDate = (date: Date) => {
    const now = new Date();
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) {
      return 'Just now';
    } else if (diffInHours < 24) {
      return `${diffInHours}h ago`;
    } else {
      const diffInDays = Math.floor(diffInHours / 24);
      return `${diffInDays}d ago`;
    }
  };

  const handlePress = () => {
    if (onPress) {
      onPress(note);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Note',
      'Are you sure you want to delete this note?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: () => onDelete?.(note.id)
        },
      ]
    );
  };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={1}>
            {note.title}
          </Text>
          <View style={styles.headerRight}>
            {isPinned && (
              <Ionicons name="pin" size={16} color={Colors.primary} style={styles.pinIcon} />
            )}
            <Text style={styles.timestamp}>
              {formatDate(note.createdAt)}
            </Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={16} color={Colors.textLight} />
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.summary} numberOfLines={2}>
          {note.summary}
        </Text>

        {note.tags.length > 0 && (
          <View style={styles.tagsContainer}>
            {note.tags.slice(0, 3).map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
            {note.tags.length > 3 && (
              <Text style={styles.moreTagsText}>+{note.tags.length - 3}</Text>
            )}
          </View>
        )}

        <View style={styles.footer}>
          <View style={styles.footerLeft}>
            {note.isVoiceNote ? (
              <Ionicons name="mic" size={16} color={Colors.primary} />
            ) : (
              <Ionicons name="text" size={16} color={Colors.textSecondary} />
            )}
            <Text style={styles.noteType}>
              {note.isVoiceNote ? 'Voice Note' : 'Text Note'}
            </Text>
          </View>
          
          {note.reminder && note.reminder.isActive && (
            <View style={styles.reminderBadge}>
              <Ionicons name="alarm" size={14} color={Colors.white} />
              <Text style={styles.reminderText}>Reminder</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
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
    elevation: 3,
  },
  content: {
    padding: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  title: {
    ...Typography.h3,
    color: Colors.textPrimary,
    flex: 1,
    marginRight: Spacing.sm,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timestamp: {
    ...Typography.small,
    color: Colors.textLight,
    marginRight: Spacing.xs,
  },
  deleteButton: {
    padding: Spacing.xs,
  },
  pinIcon: {
    marginRight: Spacing.xs,
  },
  summary: {
    ...Typography.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.sm,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: Spacing.sm,
  },
  tag: {
    backgroundColor: Colors.tagBackground,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    marginRight: Spacing.xs,
    marginBottom: Spacing.xs,
  },
  tagText: {
    ...Typography.small,
    color: Colors.tagText,
    fontWeight: '500',
  },
  moreTagsText: {
    ...Typography.small,
    color: Colors.textLight,
    alignSelf: 'center',
    marginLeft: Spacing.xs,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteType: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginLeft: Spacing.xs,
  },
  reminderBadge: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
  },
  reminderText: {
    ...Typography.small,
    color: Colors.white,
    fontWeight: '500',
    marginLeft: Spacing.xs,
  },
});

export default NoteCard;
