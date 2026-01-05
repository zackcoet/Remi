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
import { normalizeSectionName } from '../utils/entityNormalization';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../config/firebaseConfig';

interface EditSectionScreenParams {
  profileId: string;
  categoryId: string;
  sectionName: string;
  entity: string;
  existingSectionNames: string[];
  sectionEntries?: Array<{content: string, createdAt: number}>;
}

export default function EditSectionScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const params = (route.params as EditSectionScreenParams) || {};
  const { profileId, categoryId, sectionName, entity, existingSectionNames, sectionEntries: initialEntries } = params;

  // Convert normalized section name back to display format for editing
  const getDisplayName = (normalizedName: string): string => {
    return normalizedName
      .replace(/_/g, ' ')
      .replace(/\b\w/g, l => l.toUpperCase());
  };

  // Combine all entries into a single content string for editing
  const getCombinedContent = (entries?: Array<{content: string, createdAt: number}>): string => {
    if (!entries || entries.length === 0) return '';
    return entries.map(entry => entry.content).join('\n\n');
  };

  const [sectionTitle, setSectionTitle] = useState(getDisplayName(sectionName));
  const [originalTitle, setOriginalTitle] = useState(getDisplayName(sectionName));
  const [sectionContent, setSectionContent] = useState(getCombinedContent(initialEntries));
  const [originalContent, setOriginalContent] = useState(getCombinedContent(initialEntries));
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const contentInputRef = useRef<TextInput>(null);

  // Load section data on mount
  useEffect(() => {
    loadSectionData();
  }, [profileId, categoryId, sectionName]);

  const loadSectionData = async () => {
    try {
      setLoading(true);
      const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
      const profileDoc = await getDoc(profileRef);
      
      if (profileDoc.exists()) {
        const data = profileDoc.data();
        const sections = data.sections || {};
        const entries = sections[sectionName] || [];
        const combinedContent = getCombinedContent(entries);
        setSectionContent(combinedContent);
        setOriginalContent(combinedContent);
      }
    } catch (error) {
      console.error('❌ Error loading section data:', error);
    } finally {
      setLoading(false);
      // Auto-focus the content input after loading
      setTimeout(() => {
        contentInputRef.current?.focus();
      }, 100);
    }
  };

  // Check if title or content has changed
  const hasTitleChanges = sectionTitle.trim() !== originalTitle.trim();
  const hasContentChanges = sectionContent.trim() !== originalContent.trim();
  const hasChanges = hasTitleChanges || hasContentChanges;
  // Can save if title is not empty and something has changed
  const canSave = sectionTitle.trim().length > 0 && hasChanges;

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

    const trimmedTitle = sectionTitle.trim();
    if (!trimmedTitle) {
      Alert.alert('Required Field', 'Please enter a section title.');
      return;
    }

    // Normalize the new section name
    const newNormalizedName = normalizeSectionName(trimmedTitle);

    // Check if the new name conflicts with an existing section (excluding current section)
    const otherSectionNames = existingSectionNames.filter(name => name !== sectionName);
    if (otherSectionNames.includes(newNormalizedName)) {
      Alert.alert(
        'Section Exists',
        `A section named "${trimmedTitle}" already exists. Please choose a different name.`
      );
      return;
    }

    try {
      setSaving(true);
      
      // Determine the final section name (may have changed)
      const finalSectionName = newNormalizedName !== sectionName ? newNormalizedName : sectionName;
      
      // If the name changed, rename the section first
      if (newNormalizedName !== sectionName) {
        await FirebaseService.renameProfileSection(
          categoryId,
          profileId,
          sectionName,
          newNormalizedName
        );
      }

      // If content changed, update the section entries
      const trimmedContent = sectionContent.trim();
      if (hasContentChanges && trimmedContent) {
        // Split content by double newlines to preserve paragraph structure
        const contentLines = trimmedContent.split(/\n\n+/).filter(line => line.trim());
        
        // Get current section to preserve existing entries structure
        const profileRef = doc(db, 'categories', categoryId, 'memories', profileId);
        const profileDoc = await getDoc(profileRef);
        
        if (profileDoc.exists()) {
          const data = profileDoc.data();
          const sections = { ...(data.sections || {}) };
          const currentEntries = sections[finalSectionName] || [];
          
          // Replace entries with new content (each paragraph becomes an entry)
          const newEntries = contentLines.map(content => ({
            content: content.trim(),
            createdAt: Date.now(),
          }));
          
          sections[finalSectionName] = newEntries;
          
          // Update the document
          await updateDoc(profileRef, {
            sections: sections,
            updatedAt: serverTimestamp(),
          });
        }
      }

      // Navigate back with success
      navigation.goBack();
    } catch (error) {
      console.error('❌ Error saving section:', error);
      Alert.alert('Error', 'Failed to save section. Please try again.');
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
            Edit Section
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
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Section Title *</Text>
            <TextInput
              style={styles.textInput}
              value={sectionTitle}
              onChangeText={setSectionTitle}
              placeholder="e.g., Preferences, Notes, Important Info"
              placeholderTextColor={Colors.textLight}
              editable={!saving && !loading}
              returnKeyType="next"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Section Content</Text>
            <TextInput
              ref={contentInputRef}
              style={[styles.textInput, styles.multilineInput]}
              value={sectionContent}
              onChangeText={setSectionContent}
              placeholder="Add content to this section..."
              placeholderTextColor={Colors.textLight}
              multiline
              textAlignVertical="top"
              autoFocus
              editable={!saving && !loading}
            />
          </View>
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
  inputGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
    fontSize: 15,
  },
  textInput: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontSize: 17,
    lineHeight: 26,
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  multilineInput: {
    minHeight: 200,
    textAlignVertical: 'top',
  },
});

