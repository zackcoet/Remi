import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { FirebaseService } from '../services/firebaseService';

interface EditEntryScreenParams {
  profileId: string;
  categoryId: string;
  sectionName: string;
  entryIndex: number;
  currentContent: string;
  entity: string;
}

export default function EditEntryScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = (route.params as EditEntryScreenParams) || {};
  const { profileId, categoryId, sectionName, entryIndex, currentContent, entity } = params;

  const [content, setContent] = useState(currentContent || '');
  const [originalContent, setOriginalContent] = useState(currentContent || '');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    // Auto-focus the TextInput on mount
    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  }, []);

  // Check if content has changed
  const hasChanges = content.trim() !== originalContent.trim();
  // Allow saving if content changed (even if empty - will delete entry)
  const canSave = hasChanges;

  const handleCancel = () => {
    if (hasChanges) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to go back?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } else {
      navigation.goBack();
    }
  };

  const handleSave = async () => {
    if (!canSave) {
      return;
    }

    try {
      setSaving(true);
      
      // If content is empty, it will delete the entry
      await FirebaseService.updateProfileEntry(
        categoryId,
        profileId,
        sectionName,
        entryIndex,
        content.trim()
      );

      // Navigate back with success
      navigation.goBack();
    } catch (error) {
      console.error('❌ Error saving entry:', error);
      Alert.alert('Error', 'Failed to save entry. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleCancel}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            disabled={saving}
          >
            <Text style={[styles.cancelText, saving && styles.disabledText]}>
              Cancel
            </Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle} numberOfLines={1}>
            Edit Entry
          </Text>

          <TouchableOpacity
            style={styles.headerButton}
            onPress={handleSave}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            disabled={!canSave || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={Colors.primary} />
            ) : (
              <Text
                style={[
                  styles.saveText,
                  (!canSave || saving) && styles.disabledText,
                ]}
              >
                Save
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Content Area */}
        <View style={styles.contentContainer}>
          <TextInput
            ref={inputRef}
            style={styles.textInput}
            value={content}
            onChangeText={setContent}
            placeholder="Enter content..."
            placeholderTextColor={Colors.textLight}
            multiline
            textAlignVertical="top"
            autoFocus
            editable={!saving}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  keyboardView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  headerButton: {
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xs,
  },
  cancelText: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontSize: 17,
  },
  saveText: {
    ...Typography.body,
    color: Colors.primary,
    fontSize: 17,
    fontWeight: '600',
  },
  disabledText: {
    color: Colors.textLight,
  },
  headerTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: Spacing.md,
  },
  contentContainer: {
    flex: 1,
    padding: Spacing.lg,
  },
  textInput: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontSize: 17,
    lineHeight: 26,
    flex: 1,
    padding: 0,
  },
});

