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
import { mapEntityToCategory, extractEntityName } from '../utils/relationshipMapper';
import { FIXED_BUCKETS, isValidBucket, normalizeEntityName, normalizeSectionName } from '../utils/entityNormalization';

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

      // Step 2: Determine bucket from fixed list
      let finalBucket: string | null = null;
      
      // Use AI-assigned category if it's a valid fixed bucket
      if (parsed.memory?.category && isValidBucket(parsed.memory.category)) {
        finalBucket = parsed.memory.category;
        console.log("📁 AI assigned bucket:", finalBucket);
      } 
      // If we have an entity, try to map it to a bucket
      else if (parsed.memory?.entity) {
        const mappedBucket = mapEntityToCategory(parsed.memory.entity);
        if (mappedBucket && isValidBucket(mappedBucket)) {
          finalBucket = mappedBucket;
          console.log("📁 Mapped entity to bucket:", parsed.memory.entity, "→", finalBucket);
        }
      }
      
      // Step 3: Get or create the bucket category
      let categoryId: string | null = null;
      if (finalBucket) {
        categoryId = await FirebaseService.getOrCreateCategory(finalBucket);
        console.log("✅ Bucket created/found with ID:", categoryId);
      } else {
        // FALLBACK: Use "Ideas" as default bucket if we have content
        if (parsed.memory?.content) {
          finalBucket = "Ideas";
          categoryId = await FirebaseService.getOrCreateCategory(finalBucket);
          console.log("⚠️ FALLBACK: Using default bucket 'Ideas'");
        } else {
          console.log("⏭️ No bucket determined and no content - skipping memory save");
        }
      }

      // Step 4: Save entity profile memory (ALWAYS save if we have content)
      if (parsed.memory?.content && categoryId) {
        // Normalize entity and section
        const normalizedEntity = normalizeEntityName(parsed.memory.entity);
        const normalizedSection = normalizeSectionName(parsed.memory.subHeading);
        
        console.log("💾 Saving entity profile memory:");
        console.log("   - Bucket:", finalBucket);
        console.log("   - Entity:", normalizedEntity);
        console.log("   - Section:", normalizedSection);
        console.log("   - Content:", parsed.memory.content);
        
        try {
          // Use entity profile system if we have an entity
          if (normalizedEntity) {
            // Check if entity matches self contact
            const { ContactsService } = await import('../services/contactsService');
            const selfContact = await ContactsService.getSelfContact();
            const normalizedSelfName = selfContact ? normalizeEntityName(selfContact.name) : null;
            const isSelf = normalizedSelfName && normalizedEntity === normalizedSelfName;
            
            // Check if entity matches any contact (for identity resolution)
            const matchingContact = await ContactsService.findContactByName(normalizedEntity);
            
            // Resolve entity identity using identity graph
            const { resolveEntityIdentity, appendAliasesToEntityProfile } = await import('../utils/entityIdentityGraph');
            const resolved = await resolveEntityIdentity(normalizedEntity, categoryId, []);
            
            const memoryDocId = await FirebaseService.saveEntityProfileMemory(categoryId, {
              entity: resolved.entityName,
              subHeading: normalizedSection,
              content: parsed.memory.content,
            });
            console.log("✅ Entity profile memory saved with ID:", memoryDocId);
            
            if (isSelf) {
              console.log("👤 Memory stored under self identity");
            } else if (matchingContact) {
              console.log(`📇 Memory linked to contact: ${matchingContact.name}`);
            }
            
            // Append any aliases that were discovered
            if (resolved.aliasesAppended.length > 0) {
              console.log(`➕ Aliases appended: [${resolved.aliasesAppended.join(', ')}]`);
            }
          } else {
            // Fallback: save as regular memory without entity
            const memoryDocId = await FirebaseService.saveMemoryToCategory(categoryId, {
              title: parsed.memory.title || 'Untitled',
              content: parsed.memory.content,
              entity: null,
              subHeading: normalizedSection,
            });
            console.log("✅ Regular memory saved with ID:", memoryDocId);
          }
        } catch (error) {
          console.error("❌ Error saving memory, attempting final fallback:", error);
          // FINAL FALLBACK: Save to Ideas bucket as regular memory
          try {
            const fallbackCategoryId = await FirebaseService.getOrCreateCategory("Ideas");
            const memoryDocId = await FirebaseService.saveMemoryToCategory(fallbackCategoryId, {
              title: parsed.memory.title || 'Untitled',
              content: parsed.memory.content,
            });
            console.log("✅ FINAL FALLBACK: Memory saved to Ideas bucket with ID:", memoryDocId);
          } catch (fallbackError) {
            console.error("❌ CRITICAL: All memory save attempts failed:", fallbackError);
            // Don't throw - memory saving should never fail the entire operation
          }
        }
      } else {
        if (!parsed.memory?.content) {
          console.log("⏭️ Skipping memory save - no memory content");
        } else {
          console.log("⏭️ Skipping memory save - no bucket determined");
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
      // Memories is a tab inside the Main tab navigator, so use nested navigation
      navigation.navigate('Main' as never, {
        screen: 'Memories',
      } as never);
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
          <Text style={styles.headerText}>What's on your mind</Text>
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

          {/* Action Buttons Row */}
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('UploadImport' as never)}
              activeOpacity={0.7}
            >
              <Ionicons name="cloud-upload-outline" size={20} color="#6B7280" />
              <Text style={styles.actionButtonText}>Import</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => navigation.navigate('AskRemi' as never)}
              activeOpacity={0.7}
            >
              <Ionicons name="chatbubble-ellipses" size={20} color={Colors.primary} />
              <Text style={[styles.actionButtonText, { color: Colors.primary }]}>Ask Remi</Text>
            </TouchableOpacity>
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
    minHeight: 120,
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
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: '#F8F9FB',
    borderWidth: 1,
    borderColor: '#E1E5EB',
  },
  actionButtonText: {
    fontSize: 16,
    color: '#6B7280',
    fontWeight: '500',
    marginLeft: 8,
  },
});
