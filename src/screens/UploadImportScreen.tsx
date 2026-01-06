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
import * as FileSystem from 'expo-file-system/legacy';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { parseEmlFile, ParsedEmail } from '../utils/emailParser';
import { extractTextFromDocument } from '../services/documentTextExtractionService';
import { analyzeDocumentText, applyDocumentInsights, CONFIDENCE_THRESHOLD } from '../services/documentIntelligenceService';
import { uploadPdfForServerParsing } from '../services/pdfUploadService';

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
    description: 'Import emails from a specific sender',
    emoji: '📧',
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
    description: 'Import events and reminders from your calendar',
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
    
    // Outlook is temporarily disabled
    if (source === 'outlook') {
      Alert.alert('Coming Soon', `${service.name} import is coming soon.`);
      return;
    }
    
    // Handle Contacts import
    if (service.id === 'contacts') {
      navigation.navigate('ImportContacts' as never);
      return;
    }
    
    // Handle Calendar import
    if (service.id === 'calendar') {
      navigation.navigate('ImportCalendar' as never);
      return;
    }
    
    // Handle Gmail import
    if (service.id === 'gmail') {
      navigation.navigate('ImportGmail' as never);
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
          const supportedExtensions = ['txt', 'pdf', 'docx'];
          const unsupportedExtensions = ['md', 'rtf', 'doc'];
          
          if (!supportedExtensions.includes(fileExtension)) {
            const errorMessage = unsupportedExtensions.includes(fileExtension)
              ? `${fileExtension.toUpperCase()} files are not yet supported. Please use .txt, .pdf, or .docx files.`
              : `Unsupported file type: .${fileExtension}. Please use .txt, .pdf, or .docx files.`;
            
            console.warn('⚠️ Unsupported file type attempted:', fileExtension);
            Alert.alert('Unsupported File Type', errorMessage);
            setUploading(null);
            return;
          }
          
          // Additional MIME type check (allow PDF and DOCX)
          const supportedMimeTypes = [
            'text/plain',
            'application/pdf',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          ];
          if (file.mimeType && !supportedMimeTypes.includes(file.mimeType)) {
            // Only warn, don't block (file extension is the primary check)
            console.warn('⚠️ Unrecognized MIME type, but file extension is supported:', file.mimeType);
          }
          
          console.log('✅ File type validated:', fileExtension);
          console.log('📄 Processing document:', file.name);
          
          // Extract text from document
          const extractedText = await extractTextFromDocument({
            uri: file.uri,
            type: file.mimeType || '',
            name: file.name,
          });
          
          // Handle PDF routing to server
          if (extractedText === '__PDF_REQUIRES_SERVER__') {
            console.log('📤 PDF requires server parsing');
            try {
              await uploadPdfForServerParsing({
                uri: file.uri,
                name: file.name,
                type: file.mimeType || 'application/pdf',
                size: file.size,
              });
              
              Alert.alert(
                'PDF Processed',
                'Successfully processed PDF. Check logs for details.',
                [
                  {
                    text: 'OK',
                    onPress: () => {
                      navigation.goBack();
                    },
                  },
                ]
              );
            } catch (error) {
              console.error('❌ PDF processing error:', error);
              Alert.alert(
                'PDF Processing Error',
                'Failed to process PDF. Please ensure the PDF parser server is running on http://192.168.1.160:3333'
              );
            }
            setUploading(null);
            return;
          }
          
          console.log('📄 Extracted text length:', extractedText.length);
          
          // Safety guard: validate extracted text
          if (!extractedText || extractedText.length < 50) {
            console.warn('⚠️ Document too small or empty, skipping analysis');
            Alert.alert(
              'Document Too Small',
              'The document appears to be empty or too small to analyze. Please ensure the document contains readable text.'
            );
            setUploading(null);
            return;
          }
          
          // Analyze document with AI
          const analysis = await analyzeDocumentText(extractedText);
          console.log('🧠 Document insights:', analysis.insights);
          console.log('🧠 Insights found:', analysis.insights.length);
          
          // Apply confidence filtering (CRITICAL: before saving)
          const safeInsights = analysis.insights.filter((i) => i.confidence >= CONFIDENCE_THRESHOLD);
          
          console.log(`✅ Accepted insights: ${safeInsights.length} (threshold: ${CONFIDENCE_THRESHOLD})`);
          console.log(`⚠️ Filtered out: ${analysis.insights.length - safeInsights.length} low-confidence insights`);
          
          // Log filtered insights
          const filteredOut = analysis.insights.filter((i) => i.confidence < CONFIDENCE_THRESHOLD);
          if (filteredOut.length > 0) {
            console.log('⚠️ Low-confidence insights ignored:', filteredOut.map(i => ({
              type: i.type,
              confidence: i.confidence,
              preview: i.type === 'memory' ? i.content?.substring(0, 50) : i.reminderText?.substring(0, 50),
            })));
          }
          
          // Apply insights safely
          if (safeInsights.length > 0) {
            await applyDocumentInsights(safeInsights);
            console.log('📄 Document processed');
          } else {
            console.log('ℹ️ No high-confidence insights to save');
          }
          
          // Count what was saved
          const memoriesSaved = safeInsights.filter((i) => i.type === 'memory').length;
          const remindersSaved = safeInsights.filter((i) => i.type === 'reminder').length;
          
          // Show success message
          Alert.alert(
            'Document Processed',
            `Successfully processed document:\n\n• ${memoriesSaved} memories saved\n• ${remindersSaved} reminders created\n\n${filteredOut.length > 0 ? `(${filteredOut.length} low-confidence items ignored)` : ''}`,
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
            // Documents, Contacts, Calendar, and Gmail are enabled; Outlook is disabled
            const isEnabled = source === 'documents' || service.id === 'contacts' || service.id === 'calendar' || service.id === 'gmail';
            const isDisabled = source === 'outlook';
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
                  <Text style={styles.serviceDescription}>
                    {service.id === 'contacts' ? 'Bring people from your phone into Remi' : service.description}
                  </Text>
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

