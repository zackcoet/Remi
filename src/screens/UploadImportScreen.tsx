import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { parseEmlFile, ParsedEmail } from '../utils/emailParser';
import { extractDocumentText } from '../utils/documentParser';
import { parseDocumentText } from '../services/documentParserService';
import { FirebaseService } from '../services/firebaseService';
import { normalizeEntityName, normalizeSectionName } from '../utils/entityNormalization';
import { Timestamp } from 'firebase/firestore';

export type ImportSource = 'gmail' | 'outlook' | 'documents';

interface ImportService {
  id: ImportSource | 'calendar' | 'contacts';
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  description: string;
  emoji: string;
  allowedFileTypes?: string[];
}

const importServices: ImportService[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    icon: 'mail-outline',
    description: 'Upload .eml files',
    emoji: '📧',
    allowedFileTypes: ['message/rfc822'], // Only email files
  },
  {
    id: 'outlook',
    name: 'Outlook',
    icon: 'mail-outline',
    description: 'Upload .eml files',
    emoji: '📧',
    allowedFileTypes: ['message/rfc822'], // Only email files
  },
  {
    id: 'calendar',
    name: 'Calendar',
    icon: 'calendar-outline',
    description: 'Upload exported data',
    emoji: '📅',
  },
  {
    id: 'contacts',
    name: 'Contacts',
    icon: 'people-outline',
    description: 'Upload exported data',
    emoji: '👥',
  },
  {
    id: 'documents',
    name: 'Documents',
    icon: 'document-text-outline',
    description: 'PDF, Word, Notes, Contracts',
    emoji: '📄',
    allowedFileTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'], // Only document files, NO email files
  },
];

export default function UploadImportScreen() {
  const navigation = useNavigation();
  const [uploading, setUploading] = useState<string | null>(null);

  React.useEffect(() => {
    console.log('UploadImportScreen mounted');
  }, []);

  const handleServicePress = async (service: ImportService) => {
    const source = service.id as ImportSource;
    
    // Gmail and Outlook are temporarily disabled
    if (source === 'gmail' || source === 'outlook') {
      Alert.alert('Coming Soon', `${service.name} import is coming soon.`);
      return;
    }
    
    // Check if service is enabled
    const enabledSources: ImportSource[] = ['documents'];
    if (!enabledSources.includes(source)) {
      Alert.alert('Coming Soon', `${service.name} import is coming soon.`);
      return;
    }

    try {
      setUploading(service.id);

      // Determine allowed file types based on source
      let allowedTypes: string[] = [];
      let expectedExtension = '';
      
      if (source === 'gmail' || source === 'outlook') {
        // Email sources: ONLY .eml files
        allowedTypes = ['message/rfc822'];
        expectedExtension = '.eml';
      } else if (source === 'documents') {
        // Documents: PDF, Word, text files - NO email files
        allowedTypes = [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'text/plain',
        ];
        expectedExtension = '.pdf, .doc, .docx, .txt';
      }

      // Open file picker with source-specific file types
      const result = await DocumentPicker.getDocumentAsync({
        type: allowedTypes,
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        setUploading(null);
        return;
      }

      const file = result.assets[0];
      
      // Log file metadata with source context
      console.log('Uploaded file:', {
        source: source,
        name: file.name,
        size: file.size,
        type: file.mimeType,
        uri: file.uri,
      });

      // Validate file type matches source
      if (source === 'gmail' || source === 'outlook') {
        // Email sources: Must be .eml file
        if (!file.name.endsWith('.eml') && file.mimeType !== 'message/rfc822') {
          Alert.alert(
            'Invalid File Type',
            `Please upload an .eml file for ${service.name} import. Email files must be uploaded through Gmail or Outlook.`
          );
          setUploading(null);
          return;
        }

        // Read and parse email file
        const fileContent = await FileSystem.readAsStringAsync(file.uri);
        const parsedEmail = parseEmlFile(fileContent);
        
        if (parsedEmail) {
          // Add source context to parsed email
          const emailWithSource = {
            ...parsedEmail,
            source: source,
          };
          
          // Navigate to preview screen with source context
          navigation.navigate('EmailPreview' as never, {
            email: emailWithSource,
            fileName: file.name,
            source: source,
          } as never);
        } else {
          Alert.alert('Error', 'Failed to parse email file. Please try again.');
        }
      } else if (source === 'documents') {
        // Documents: Extract text and parse with AI
        try {
          console.log('📄 Processing document:', file.name);
          
          // HARDEN: Validate file type before processing
          const fileExtension = file.name.toLowerCase().split('.').pop() || '';
          const supportedExtensions = ['txt'];
          const unsupportedExtensions = ['docx', 'pdf', 'md', 'rtf'];
          
          if (!supportedExtensions.includes(fileExtension)) {
            const errorMessage = unsupportedExtensions.includes(fileExtension)
              ? `${fileExtension.toUpperCase()} files are not yet supported. Please use .txt files for document intelligence.`
              : `Unsupported file type: .${fileExtension}. Please use .txt files for document intelligence.`;
            
            console.warn('⚠️ Unsupported file type attempted:', fileExtension);
            Alert.alert('Unsupported File Type', errorMessage);
            setUploading(null);
            return;
          }
          
          // Additional MIME type check
          if (file.mimeType && file.mimeType !== 'text/plain') {
            console.warn('⚠️ Unsupported MIME type:', file.mimeType);
            Alert.alert(
              'Unsupported File Type',
              'Only plain text files (.txt) are supported for document intelligence at this time.'
            );
            setUploading(null);
            return;
          }
          
          console.log('✅ File type validated:', fileExtension);
          
          // Extract text from document
          const documentText = await extractDocumentText(file.uri, file.name);
          
          // Validate extracted text exists
          if (!documentText.text || documentText.text.trim().length === 0) {
            throw new Error('Document appears to be empty or could not be read.');
          }
          
          console.log('✅ Document text extracted:', documentText.text.length, 'characters');
          
          // Parse document with AI
          const parsed = await parseDocumentText(documentText.text);
          console.log('✅ Document parsed:', {
            entities: parsed.entities.length,
            reminders: parsed.reminders.length,
          });
          
          // Process entities
          let entitiesSaved = 0;
          for (const entity of parsed.entities) {
            try {
              // Get or create category
              const categoryId = await FirebaseService.getOrCreateCategory(entity.category);
              console.log(`📁 Category "${entity.category}" found/created:`, categoryId);
              
              // Normalize entity and section names
              const normalizedEntity = normalizeEntityName(entity.entity);
              const normalizedSection = normalizeSectionName(entity.section);
              
              if (normalizedEntity) {
                // Save to entity profile
                await FirebaseService.saveEntityProfileMemory(categoryId, {
                  entity: normalizedEntity,
                  subHeading: normalizedSection,
                  content: entity.content,
                });
                entitiesSaved++;
                console.log(`✅ Entity saved: ${normalizedEntity} → ${normalizedSection}`);
              } else {
                // Fallback: save as regular memory
                await FirebaseService.saveMemoryToCategory(categoryId, {
                  title: entity.entity || 'Untitled',
                  content: entity.content,
                  entity: null,
                  subHeading: normalizedSection,
                });
                entitiesSaved++;
                console.log(`✅ Memory saved to category: ${entity.category}`);
              }
            } catch (error) {
              console.error(`❌ Error saving entity:`, error);
              // Continue with next entity
            }
          }
          
          // Process reminders
          let remindersSaved = 0;
          for (const reminder of parsed.reminders) {
            try {
              // Determine category from related entity or default to "Work"
              let categoryName = 'Work'; // Default
              
              // Try to find category from related entity
              if (reminder.relatedEntity) {
                const relatedEntityData = parsed.entities.find(
                  e => e.entity.toLowerCase() === reminder.relatedEntity?.toLowerCase()
                );
                if (relatedEntityData) {
                  categoryName = relatedEntityData.category;
                }
              }
              
              // Get or create category
              const categoryId = await FirebaseService.getOrCreateCategory(categoryName);
              
              // Parse datetime string to Firestore Timestamp
              const reminderDate = new Date(reminder.datetime);
              const firestoreTimestamp = Timestamp.fromDate(reminderDate);
              
              // Save reminder
              await FirebaseService.saveReminderToCategory(categoryId, {
                reminder: reminder.title,
                datetime: firestoreTimestamp,
                tags: [],
              });
              remindersSaved++;
              console.log(`✅ Reminder saved: ${reminder.title} at ${reminder.datetime}`);
            } catch (error) {
              console.error(`❌ Error saving reminder:`, error);
              // Continue with next reminder
            }
          }
          
          // Show success message
          Alert.alert(
            'Document Processed',
            `Successfully processed document:\n\n• ${entitiesSaved} entities saved\n• ${remindersSaved} reminders created`,
            [
              {
                text: 'OK',
                onPress: () => {
                  // Navigate back or to memories screen
                  navigation.goBack();
                },
              },
            ]
          );
        } catch (error) {
          console.error('❌ Error processing document:', error);
          Alert.alert(
            'Error Processing Document',
            error instanceof Error ? error.message : 'Failed to process document. Please try again.'
          );
        }
      }

      setUploading(null);
    } catch (error) {
      console.error('❌ Error handling file upload:', error);
      Alert.alert('Error', 'Failed to upload file. Please try again.');
      setUploading(null);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Import</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Services List */}
        <View style={styles.servicesList}>
          {importServices.map((service) => {
            const source = service.id as ImportSource;
            // Only Documents is enabled; Gmail and Outlook are disabled
            const isEnabled = source === 'documents';
            const isDisabled = source === 'gmail' || source === 'outlook';
            const isUploading = uploading === service.id;

            return (
              <TouchableOpacity
                key={service.id}
                style={[
                  styles.serviceCard,
                  isEnabled && styles.serviceCardEnabled,
                  isDisabled && styles.serviceCardDisabled,
                  isUploading && styles.serviceCardUploading,
                ]}
                onPress={() => handleServicePress(service)}
                activeOpacity={isDisabled ? 1 : 0.7}
                disabled={isUploading || isDisabled}
              >
                <View style={styles.serviceIconContainer}>
                  <Text style={styles.serviceEmoji}>{service.emoji}</Text>
                </View>
                <View style={styles.serviceContent}>
                  <Text style={styles.serviceName}>{service.name}</Text>
                  <Text style={styles.serviceDescription}>{service.description}</Text>
                </View>
                {isUploading ? (
                  <ActivityIndicator size="small" color={Colors.primary} />
                ) : isEnabled ? (
                  <Ionicons name="chevron-forward" size={20} color={Colors.textSecondary} />
                ) : (
                  <View style={styles.serviceBadge}>
                    <Text style={styles.comingSoonText}>Coming soon</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Privacy Copy */}
        <View style={styles.privacyContainer}>
          <Text style={styles.privacyText}>
            Remi only learns from what you upload. No inbox access.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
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
  },
  headerPlaceholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  servicesList: {
    gap: Spacing.md,
  },
  serviceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    opacity: 0.6,
  },
  serviceCardEnabled: {
    opacity: 1,
    borderColor: Colors.primary,
    borderWidth: 1.5,
  },
  serviceCardDisabled: {
    opacity: 0.4,
  },
  serviceCardUploading: {
    opacity: 0.7,
  },
  serviceIconContainer: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: Spacing.md,
  },
  serviceEmoji: {
    fontSize: 24,
  },
  serviceContent: {
    flex: 1,
  },
  serviceName: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs / 2,
  },
  serviceDescription: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 14,
  },
  serviceBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.background,
  },
  comingSoonText: {
    ...Typography.small,
    color: Colors.textLight,
    fontSize: 12,
    fontWeight: '500',
  },
  privacyContainer: {
    marginTop: Spacing.xl,
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
  },
  privacyText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});

