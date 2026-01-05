import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Modal,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { normalizeSectionName } from '../utils/entityNormalization';

interface AddSectionModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (sectionName: string, initialContent: string) => Promise<void>;
  existingSectionNames?: string[];
}

export default function AddSectionModal({
  visible,
  onClose,
  onSave,
  existingSectionNames = [],
}: AddSectionModalProps) {
  const insets = useSafeAreaInsets();
  const [sectionTitle, setSectionTitle] = useState('');
  const [sectionContent, setSectionContent] = useState('');
  const [saving, setSaving] = useState(false);
  const titleInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (visible) {
      // Reset form when modal opens
      setSectionTitle('');
      setSectionContent('');
      // Auto-focus title input
      setTimeout(() => {
        titleInputRef.current?.focus();
      }, 100);
    }
  }, [visible]);

  const handleSave = async () => {
    const trimmedTitle = sectionTitle.trim();
    if (!trimmedTitle) {
      Alert.alert('Required Field', 'Please enter a section title.');
      return;
    }

    // Normalize section name
    const normalizedName = normalizeSectionName(trimmedTitle);

    // Check if section already exists
    if (existingSectionNames.includes(normalizedName)) {
      Alert.alert(
        'Section Exists',
        `A section named "${trimmedTitle}" already exists. Please choose a different name.`
      );
      return;
    }

    try {
      setSaving(true);
      await onSave(normalizedName, sectionContent.trim());
      // Reset form
      setSectionTitle('');
      setSectionContent('');
      onClose();
    } catch (error) {
      console.error('❌ Error saving section:', error);
      Alert.alert('Error', 'Failed to save section. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (sectionTitle.trim() || sectionContent.trim()) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to close?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setSectionTitle('');
              setSectionContent('');
              onClose();
            },
          },
        ]
      );
    } else {
      onClose();
    }
  };

  const canSave = sectionTitle.trim().length > 0;

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleCancel}
    >
      <KeyboardAvoidingView
        style={styles.modalOverlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.backdrop}
            activeOpacity={1}
            onPress={handleCancel}
          />
          <View style={[styles.modalContent, { paddingBottom: insets.bottom + Spacing.lg }]}>
            {/* Header */}
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Section</Text>
              <TouchableOpacity
                onPress={handleCancel}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                disabled={saving}
              >
                <Ionicons name="close" size={24} color={Colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {/* Form */}
            <View style={styles.form}>
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Section Title *</Text>
                <TextInput
                  ref={titleInputRef}
                  style={styles.textInput}
                  value={sectionTitle}
                  onChangeText={setSectionTitle}
                  placeholder="e.g., Preferences, Notes, Important Info"
                  placeholderTextColor={Colors.textLight}
                  autoFocus
                  editable={!saving}
                  returnKeyType="next"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Initial Content (Optional)</Text>
                <TextInput
                  style={[styles.textInput, styles.multilineInput]}
                  value={sectionContent}
                  onChangeText={setSectionContent}
                  placeholder="Add some content to get started..."
                  placeholderTextColor={Colors.textLight}
                  multiline
                  textAlignVertical="top"
                  editable={!saving}
                />
              </View>
            </View>

            {/* Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton]}
                onPress={handleCancel}
                disabled={saving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.saveButton, !canSave && styles.disabledButton]}
                onPress={handleSave}
                disabled={!canSave || saving}
              >
                {saving ? (
                  <ActivityIndicator size="small" color={Colors.white} />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  backdrop: {
    flex: 1,
  },
  modalContent: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.lg,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  modalTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  form: {
    marginBottom: Spacing.lg,
  },
  inputGroup: {
    marginBottom: Spacing.md,
  },
  label: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  textInput: {
    ...Typography.body,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  multilineInput: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginTop: Spacing.md,
  },
  modalButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cancelButtonText: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: Colors.primary,
  },
  disabledButton: {
    backgroundColor: Colors.textLight,
    opacity: 0.5,
  },
  saveButtonText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
  },
});

