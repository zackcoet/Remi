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
import { parseLocalDateTime } from '../utils/dateUtils';
import { Timestamp } from 'firebase/firestore';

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
      console.log("✅ Parsed reminder:", JSON.stringify(parsed, null, 2));

      // Step 2: Determine category name - ONLY create if AI explicitly assigns one
      let categoryId: string | null = null;
      if (parsed.memory?.category) {
        const categoryName = parsed.memory.category;
        console.log("📁 AI assigned category:", categoryName);
        categoryId = await FirebaseService.getOrCreateCategory(categoryName);
        console.log("✅ Category created/found with ID:", categoryId);
      } else {
        console.log("⏭️ No category assigned by AI - skipping category creation");
      }

      // Step 3: Save memory if memory content exists AND category was assigned
      if (parsed.memory?.content && categoryId) {
        console.log("💾 Saving memory to category:", categoryId);
        console.log("   - Title:", parsed.memory.title);
        console.log("   - Content:", parsed.memory.content);
        
        const memoryDocId = await FirebaseService.saveMemoryToCategory(categoryId, {
          title: parsed.memory.title,
          content: parsed.memory.content,
        });
        console.log("✅ Memory saved with ID:", memoryDocId);
      } else {
        if (!parsed.memory?.content) {
          console.log("⏭️ Skipping memory save - no memory content");
        } else {
          console.log("⏭️ Skipping memory save - no category assigned by AI");
        }
      }

      // Step 4: Save reminder if reminder and datetime exist
      // Use categoryId if available, otherwise create a default category
      if (parsed.reminder && parsed.datetime) {
        let reminderCategoryId = categoryId;
        if (!reminderCategoryId) {
          // Fallback: use rule-based detection for reminder category
          const categoryDetection = detectCategory(text, undefined);
          const fallbackCategory = categoryDetection.categoryName || "General";
          console.log("📁 Creating fallback category for reminder:", fallbackCategory);
          reminderCategoryId = await FirebaseService.getOrCreateCategory(fallbackCategory);
        }
        
        // Parse datetime string to local Date, then convert to Firestore Timestamp
        console.log("📅 Parsing datetime:", parsed.datetime);
        const localDate = parseLocalDateTime(parsed.datetime);
        const firestoreTimestamp = Timestamp.fromDate(localDate);
        console.log("📅 Converted to local Date:", localDate);
        console.log("📅 Firestore Timestamp:", firestoreTimestamp);
        
        console.log("📌 Saving reminder to category:", reminderCategoryId);
        const reminderDocId = await FirebaseService.saveReminderToCategory(reminderCategoryId, {
          reminder: parsed.reminder,
          datetime: firestoreTimestamp,
          tags: parsed.tags,
        });
        console.log("✅ Reminder saved with ID:", reminderDocId);
      } else {
        console.log("⏭️ Skipping reminder save - no reminder or datetime");
      }

      // Step 6: Navigate to Memories screen to show the new memory
      navigation.navigate('Memories' as never);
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
