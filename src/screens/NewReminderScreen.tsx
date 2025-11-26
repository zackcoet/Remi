import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { parseReminderText } from '../services/reminderParser';
import { detectCategory } from '../utils/categoryDetection';
import { FirebaseService } from '../services/firebaseService';

export default function NewReminderScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);

  const handleCreateReminder = async () => {
    if (!text.trim() || loading) return;

    setLoading(true);
    try {
      // Step 1: Parse the reminder text using AI
      const parsed = await parseReminderText(text);
      console.log("✅ Parsed reminder:", parsed);

      // Step 2: Detect category using hybrid approach
      const categoryDetection = detectCategory(text, parsed.memory.category);
      console.log("🔍 Category detection:", categoryDetection);

      // Step 3: Get or create the category in Firestore
      const categoryId = await FirebaseService.getOrCreateCategory(categoryDetection.categoryName);
      console.log("📁 Category ID:", categoryId);

      // Step 4: Save memory fact to nested structure
      const memoryDocId = await FirebaseService.saveMemoryToCategory(
        categoryId,
        parsed.memory.fact,
        categoryDetection.subcategory
      );
      console.log("🧠 Saved memory fact:", memoryDocId);

      // Step 5: Save reminder to nested structure
      const reminderDocId = await FirebaseService.saveReminderToCategory(categoryId, {
        reminder: parsed.reminder,
        datetime: parsed.datetime,
        tags: parsed.tags,
      });
      console.log("📌 Saved reminder:", reminderDocId);

      // Step 6: Navigate back after all saves succeed
      navigation.goBack();
    } catch (error) {
      console.error("❌ Error creating reminder:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    navigation.goBack();
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoidingView}
      >
        {/* Header with close button */}
        <View style={styles.header}>
          <Text style={styles.headerText}>New Reminder</Text>
          <TouchableOpacity
            onPress={handleClose}
            style={styles.closeButton}
            activeOpacity={0.7}
          >
            <Ionicons name="close" size={22} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Text Input */}
          <View style={styles.inputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="What do you want to remember?"
              placeholderTextColor="#9CA3AF"
              value={text}
              onChangeText={setText}
              multiline
              textAlignVertical="top"
              autoFocus
            />
          </View>
        </ScrollView>

        {/* Create Reminder Button - Fixed at bottom */}
        <View style={[styles.buttonContainer, { paddingBottom: insets.bottom + 20 }]}>
          <TouchableOpacity
            style={[
              styles.createButton,
              (!text.trim() || loading) && styles.createButtonDisabled
            ]}
            onPress={handleCreateReminder}
            disabled={!text.trim() || loading}
            activeOpacity={0.8}
          >
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                <Text style={[styles.loadingText, { marginLeft: 8 }]}>Saving...</Text>
              </View>
            ) : (
              <Text style={styles.createButtonText}>Create Reminder</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 20,
  },
  headerText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111111',
    letterSpacing: -0.5,
  },
  closeButton: {
    padding: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 100,
  },
  inputContainer: {
    marginBottom: 16,
  },
  textInput: {
    minHeight: 300,
    fontSize: 18,
    lineHeight: 28,
    backgroundColor: '#F8F9FB',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E1E5EB',
    padding: 16,
    color: '#111111',
    fontWeight: '400',
  },
  buttonContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  createButton: {
    width: '100%',
    backgroundColor: '#8B5CF6',
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B5CF6',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  createButtonDisabled: {
    backgroundColor: '#E5E7EB',
    shadowOpacity: 0,
    elevation: 0,
  },
  createButtonText: {
    fontSize: 17,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 17,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
