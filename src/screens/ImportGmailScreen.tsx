import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
  Animated,
  TextInput,
  Linking,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { FirebaseService } from '../services/firebaseService';
import { Timestamp } from 'firebase/firestore';
import { auth } from '../config/firebaseConfig';

interface GmailEmail {
  id: string;
  subject: string;
  sender: string;
  receivedAt: number; // Unix timestamp (seconds)
  snippet: string;
  source: 'gmail_import';
}

interface EmailWithIndex extends GmailEmail {
  originalIndex: number;
}

// Firebase Functions base URL
// In production, replace with your Firebase Functions URL
const FUNCTIONS_BASE_URL = process.env.EXPO_PUBLIC_FUNCTIONS_URL || 'https://YOUR_REGION-YOUR_PROJECT.cloudfunctions.net';

export default function ImportGmailScreen() {
  const navigation = useNavigation();
  const [senderEmail, setSenderEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [authenticating, setAuthenticating] = useState(false);
  const [emails, setEmails] = useState<GmailEmail[]>([]);
  const [selectedEmails, setSelectedEmails] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number>(0);
  const [totalSelected, setTotalSelected] = useState<number>(0);
  const [progressAnim] = useState(new Animated.Value(0));

  // Update total selected count when selection changes
  React.useEffect(() => {
    setTotalSelected(selectedEmails.size);
  }, [selectedEmails]);

  // Validate email format
  const isValidEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
  };

  const handleConnectGmail = async () => {
    const trimmedEmail = senderEmail.trim();
    
    if (!trimmedEmail) {
      Alert.alert('Email Required', 'Please enter a sender email address.');
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      Alert.alert('Invalid Email', 'Please enter a valid email address.');
      return;
    }

    try {
      setAuthenticating(true);

      // Get Firebase Auth token for backend authentication
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Authentication Required', 'Please sign in to import Gmail.');
        return;
      }

      const idToken = await user.getIdToken();

      // Step 1: Initiate OAuth flow via Firebase Function
      const authResponse = await fetch(`${FUNCTIONS_BASE_URL}/authGmail`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
      });

      if (!authResponse.ok) {
        const errorData = await authResponse.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to initiate Gmail authentication');
      }

      const { authUrl, state } = await authResponse.json();

      console.log('📧 Opening Gmail OAuth URL');

      // Step 2: Open OAuth consent screen in browser
      const canOpen = await Linking.canOpenURL(authUrl);
      if (canOpen) {
        await Linking.openURL(authUrl);
        
        // Show instruction alert
        Alert.alert(
          'Gmail Authentication',
          'Please complete authentication in your browser. After authorizing, you will be redirected back to Remi.',
          [{ text: 'OK' }]
        );
      } else {
        throw new Error('Cannot open OAuth URL');
      }
    } catch (error) {
      console.error('❌ Error connecting to Gmail:', error);
      Alert.alert(
        'Authentication Error',
        'Failed to connect to Gmail. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setAuthenticating(false);
    }
  };


  // Sort emails (newest first - already sorted, but useMemo for consistency)
  const sortedEmails = useMemo(() => {
    return emails.map((email, index) => ({ ...email, originalIndex: index }));
  }, [emails]);

  const toggleEmail = (index: number) => {
    const newSelected = new Set(selectedEmails);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedEmails(newSelected);
  };

  const selectAll = () => {
    const allIndices = new Set(sortedEmails.map((_, index) => index));
    setSelectedEmails(allIndices);
  };

  const deselectAll = () => {
    setSelectedEmails(new Set());
  };

  const formatEmailDate = (timestamp: number): string => {
    // Convert Unix timestamp (seconds) to Date
    const date = new Date(timestamp * 1000);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
      });
    }
  };

  const importSelectedEmails = async () => {
    if (selectedEmails.size === 0) {
      Alert.alert('No Selection', 'Please select at least one email to import.');
      return;
    }

    try {
      setImporting(true);
      setImportedCount(0);
      progressAnim.setValue(0);

      // Get or create "Work" category (default for Gmail imports)
      const categoryId = await FirebaseService.getOrCreateCategory('Work');
      console.log(`📁 Using category "Work":`, categoryId);

      const selectedEmailsList = Array.from(selectedEmails)
        .map(index => sortedEmails[index])
        .filter(Boolean);

      setTotalSelected(selectedEmailsList.length);

      // Get Firebase Auth token
      const user = auth.currentUser;
      if (!user) {
        Alert.alert('Authentication Required', 'Please sign in to import Gmail.');
        setImporting(false);
        return;
      }

      const idToken = await user.getIdToken();

      let imported = 0;
      let skipped = 0;
      const importedMessageIds: string[] = [];

      for (let i = 0; i < selectedEmailsList.length; i++) {
        const email = selectedEmailsList[i];

        try {
          // Convert email to reminder format
          // receivedAt is Unix timestamp in seconds, convert to Date
          const emailDate = new Date(email.receivedAt * 1000);
          const datetime = Timestamp.fromDate(emailDate);

          // Create reminder title from email subject
          const reminderTitle = email.subject || '(No Subject)';

          // Save reminder to category
          await FirebaseService.saveReminderToCategory(categoryId, {
            reminder: reminderTitle,
            datetime: datetime,
            tags: ['gmail_import', email.sender].filter(Boolean),
          });

          imported++;
          importedMessageIds.push(email.id);
          setImportedCount(imported);
          console.log(`✅ Email imported: ${email.subject}`);

          // Update progress after each successful import
          const progress = (i + 1) / selectedEmailsList.length;
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();
        } catch (error) {
          console.error(`❌ Error importing email ${email.subject}:`, error);
          skipped++;

          // Update progress even for failed emails
          const progress = (i + 1) / selectedEmailsList.length;
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();
        }
      }

      // Mark all imported emails as imported in backend (for deduplication)
      if (importedMessageIds.length > 0) {
        try {
          await fetch(`${FUNCTIONS_BASE_URL}/markGmailImported`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${idToken}`,
            },
            body: JSON.stringify({
              messageIds: importedMessageIds,
              senderEmail: senderEmail.trim(),
            }),
          });
          console.log(`✅ Marked ${importedMessageIds.length} emails as imported`);
        } catch (markError) {
          console.error('⚠️ Failed to mark emails as imported:', markError);
          // Non-critical, continue
        }
      }

      // Ensure progress reaches 100%
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start();

      console.log(`📊 Import complete: ${imported} imported, ${skipped} skipped`);

      Alert.alert(
        'Import Complete',
        `Successfully imported ${imported} email${imported !== 1 ? 's' : ''}.\n\n${skipped > 0 ? `${skipped} email${skipped !== 1 ? 's were' : ' was'} skipped (errors).` : ''}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error importing emails:', error);
      Alert.alert(
        'Import Error',
        'Failed to import emails. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setImporting(false);
    }
  };

  const isAllSelected = sortedEmails.length > 0 && sortedEmails.every((_, index) => selectedEmails.has(index));
  const hasSelection = selectedEmails.size > 0;
  const canConnect = senderEmail.trim().length > 0 && isValidEmail(senderEmail.trim());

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
        <Text style={styles.headerTitle}>Import Gmail</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {emails.length === 0 ? (
        // Email Input Screen
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.inputSection}>
            <Text style={styles.inputLabel}>Sender email address</Text>
            <TextInput
              style={styles.emailInput}
              placeholder="example@gmail.com"
              placeholderTextColor={Colors.textLight}
              value={senderEmail}
              onChangeText={setSenderEmail}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!authenticating}
            />
            <Text style={styles.helperText}>
              Only emails from this address will be imported
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.connectButton,
              (!canConnect || authenticating) && styles.connectButtonDisabled,
            ]}
            onPress={handleConnectGmail}
            disabled={!canConnect || authenticating}
            activeOpacity={0.8}
          >
            {authenticating ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Text style={styles.connectButtonText}>Connect Gmail</Text>
            )}
          </TouchableOpacity>

          <View style={styles.infoBox}>
            <Ionicons name="information-circle-outline" size={20} color={Colors.textSecondary} />
            <Text style={styles.infoText}>
              Remi will only access emails from the specified sender. Your full inbox will not be read.
            </Text>
          </View>
        </ScrollView>
      ) : (
        // Email Preview Screen
        <>
          {/* Selection Controls */}
          {!importing && (
            <View style={styles.controlsContainer}>
              <TouchableOpacity
                style={styles.controlButton}
                onPress={isAllSelected ? deselectAll : selectAll}
                activeOpacity={0.7}
              >
                <Text style={styles.controlButtonText}>
                  {isAllSelected ? 'Deselect All' : 'Select All'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.selectionCount}>
                {selectedEmails.size} of {emails.length} selected
              </Text>
            </View>
          )}

          {/* Progress UI (shown during import) */}
          {importing && totalSelected > 0 ? (
            <View style={styles.progressContainer}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressTitle}>Importing emails…</Text>
              </View>
              <Text style={styles.progressSubtext}>
                This can take a while if you have many emails.
              </Text>

              {/* Progress Bar */}
              <View style={styles.progressBarContainer}>
                <Animated.View
                  style={[
                    styles.progressBarFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0%', '100%'],
                      }),
                    },
                  ]}
                />
              </View>

              {/* Progress Counter */}
              <Text style={styles.progressCounter}>
                Importing {importedCount} of {totalSelected} selected emails
              </Text>
            </View>
          ) : null}

          {/* Emails List */}
          {!importing ? (
            <ScrollView
              style={styles.scrollView}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {sortedEmails.map((email, index) => {
                const isSelected = selectedEmails.has(index);

                return (
                  <TouchableOpacity
                    key={email.id}
                    style={[
                      styles.emailRow,
                      isSelected && styles.emailRowSelected,
                    ]}
                    onPress={() => toggleEmail(index)}
                    activeOpacity={0.7}
                  >
                    <View style={styles.emailCheckbox}>
                      <View
                        style={[
                          styles.checkbox,
                          isSelected && styles.checkboxSelected,
                        ]}
                      >
                        {isSelected && (
                          <Ionicons name="checkmark" size={16} color={Colors.white} />
                        )}
                      </View>
                    </View>

                    <View style={styles.emailInfo}>
                      <Text style={styles.emailSubject}>{email.subject}</Text>
                      <View style={styles.emailDetails}>
                        <Text style={styles.emailDate}>
                          {formatEmailDate(email.receivedAt)}
                        </Text>
                        <Text style={styles.emailSender}>
                          • {email.sender}
                        </Text>
                      </View>
                      {email.snippet && (
                        <Text style={styles.emailSnippet} numberOfLines={2}>
                          {email.snippet}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <View style={styles.importingContainer}>
              <ActivityIndicator size="large" color={Colors.primary} />
            </View>
          )}

          {/* Import Button */}
          {!importing && (
            <View style={styles.buttonContainer}>
              <TouchableOpacity
                style={[
                  styles.importButton,
                  !hasSelection && styles.importButtonDisabled,
                ]}
                onPress={importSelectedEmails}
                disabled={!hasSelection}
                activeOpacity={0.8}
              >
                <Text style={styles.importButtonText}>
                  Import Selected ({selectedEmails.size})
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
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
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  headerPlaceholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
  },
  inputSection: {
    marginBottom: Spacing.xl,
  },
  inputLabel: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  emailInput: {
    ...Typography.body,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.xs,
  },
  helperText: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginTop: Spacing.xs,
  },
  connectButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  connectButtonDisabled: {
    opacity: 0.5,
  },
  connectButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontWeight: '600',
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  infoText: {
    ...Typography.small,
    color: Colors.textSecondary,
    flex: 1,
    marginLeft: Spacing.xs,
    lineHeight: 18,
  },
  controlsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.background,
  },
  controlButton: {
    paddingVertical: Spacing.xs,
    paddingHorizontal: Spacing.md,
  },
  controlButtonText: {
    ...Typography.body,
    color: Colors.primary,
    fontWeight: '600',
  },
  selectionCount: {
    ...Typography.small,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  emailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emailRowSelected: {
    backgroundColor: Colors.background,
    borderColor: Colors.primary,
  },
  emailCheckbox: {
    marginRight: Spacing.md,
    marginTop: 2,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  checkboxSelected: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  emailInfo: {
    flex: 1,
  },
  emailSubject: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: 4,
  },
  emailDetails: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4,
  },
  emailDate: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginRight: Spacing.xs,
  },
  emailSender: {
    ...Typography.small,
    color: Colors.textLight,
  },
  emailSnippet: {
    ...Typography.small,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  buttonContainer: {
    padding: Spacing.lg,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.white,
  },
  importButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  importButtonDisabled: {
    opacity: 0.5,
  },
  importButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontWeight: '600',
  },
  progressContainer: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.lg,
    margin: Spacing.lg,
  },
  progressHeader: {
    marginBottom: Spacing.xs,
  },
  progressTitle: {
    ...Typography.h3,
    color: Colors.textPrimary,
    fontWeight: '600',
    marginBottom: Spacing.xs,
  },
  progressSubtext: {
    ...Typography.small,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    lineHeight: 18,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: Colors.border,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressCounter: {
    ...Typography.small,
    color: Colors.textSecondary,
    textAlign: 'center',
    fontWeight: '500',
  },
  importingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

