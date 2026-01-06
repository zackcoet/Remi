import React, { useState, useEffect, useMemo } from 'react';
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
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { ContactsService } from '../services/contactsService';

interface ImportedContact {
  name: string;
  phone?: string;
  email?: string;
  birthday?: string;
  company?: string;
  jobTitle?: string;
  note?: string;
}

interface ContactWithIndex extends ImportedContact {
  originalIndex: number;
}

type RouteParams = {
  contacts: ImportedContact[];
};

export default function ImportContactsPreviewScreen() {
  const navigation = useNavigation();
  const route = useRoute<RouteProp<{ params: RouteParams }, 'params'>>();
  const contacts = route.params?.contacts || [];

  const [selectedContacts, setSelectedContacts] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number>(0);
  const [totalSelected, setTotalSelected] = useState<number>(0);
  const [failedCount, setFailedCount] = useState<number>(0);
  const [progressAnim] = useState(new Animated.Value(0));
  const [searchQuery, setSearchQuery] = useState('');

  // Update total selected count when selection changes
  useEffect(() => {
    setTotalSelected(selectedContacts.size);
  }, [selectedContacts]);

  // Sort contacts alphabetically (case-insensitive)
  const sortedContacts = useMemo(() => {
    return [...contacts]
      .map((contact, index) => ({ ...contact, originalIndex: index }))
      .sort((a, b) => {
        const nameA = (a.name || '').toLowerCase().trim();
        const nameB = (b.name || '').toLowerCase().trim();
        return nameA.localeCompare(nameB);
      });
  }, [contacts]);

  // Filter contacts based on search query
  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) {
      return sortedContacts;
    }

    const query = searchQuery.toLowerCase().trim();
    return sortedContacts.filter((contact) => {
      const name = (contact.name || '').toLowerCase();
      return name.includes(query);
    });
  }, [sortedContacts, searchQuery]);

  const toggleContact = (originalIndex: number) => {
    const newSelected = new Set(selectedContacts);
    if (newSelected.has(originalIndex)) {
      newSelected.delete(originalIndex);
    } else {
      newSelected.add(originalIndex);
    }
    setSelectedContacts(newSelected);
  };

  const selectAll = () => {
    const allIndices = new Set(filteredContacts.map((contact) => contact.originalIndex));
    setSelectedContacts(allIndices);
  };

  const deselectAll = () => {
    setSelectedContacts(new Set());
  };

  const importSelectedContacts = async () => {
    if (selectedContacts.size === 0) {
      Alert.alert('No Selection', 'Please select at least one contact to import.');
      return;
    }

    try {
      setImporting(true);
      setImportedCount(0);
      setFailedCount(0);
      progressAnim.setValue(0);

      const selectedContactsList = Array.from(selectedContacts)
        .map(index => contacts[index])
        .filter(Boolean);

      setTotalSelected(selectedContactsList.length);

      let imported = 0;
      let skipped = 0;
      let failed = 0;

      for (let i = 0; i < selectedContactsList.length; i++) {
        const contact = selectedContactsList[i];

        try {
          // Check for duplicates
          const isDuplicate = await ContactsService.checkDuplicate(contact);

          if (isDuplicate) {
            console.log(`⏭️ Skipping duplicate: ${contact.name}`);
            skipped++;
            // Update progress even for skipped contacts
            const progress = (i + 1) / selectedContactsList.length;
            Animated.timing(progressAnim, {
              toValue: progress,
              duration: 100,
              useNativeDriver: false,
            }).start();
            continue;
          }

          // Save to Contacts collection
          await ContactsService.saveContact({
            name: contact.name,
            phone: contact.phone,
            email: contact.email,
            birthday: contact.birthday,
            company: contact.company,
            jobTitle: contact.jobTitle,
            note: contact.note,
            type: 'person',
            source: 'device_import',
          });

          imported++;
          setImportedCount(imported);
          console.log(`✅ Contact saved: ${contact.name}`);

          // Update progress after each successful save
          const progress = (i + 1) / selectedContactsList.length;
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();
        } catch (error) {
          console.error(`❌ Error importing contact ${contact.name}:`, error);
          failed++;
          skipped++;
          setFailedCount(failed);

          // Update progress even for failed contacts
          const progress = (i + 1) / selectedContactsList.length;
          Animated.timing(progressAnim, {
            toValue: progress,
            duration: 100,
            useNativeDriver: false,
          }).start();
        }
      }

      // Ensure progress reaches 100%
      Animated.timing(progressAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: false,
      }).start();

      console.log(`📊 Import complete: ${imported} imported, ${skipped} skipped, ${failed} failed`);

      Alert.alert(
        'Import Complete',
        `Successfully imported ${imported} contact${imported !== 1 ? 's' : ''}.\n\n${skipped > 0 ? `${skipped} contact${skipped !== 1 ? 's were' : ' was'} skipped (duplicates or errors).` : ''}`,
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('❌ Error importing contacts:', error);
      Alert.alert(
        'Import Error',
        'Failed to import contacts. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setImporting(false);
    }
  };

  const isAllSelected = filteredContacts.length > 0 && filteredContacts.every((contact) => selectedContacts.has(contact.originalIndex));
  const hasSelection = selectedContacts.size > 0;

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
        <Text style={styles.headerTitle}>Select Contacts</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      {/* Search Bar */}
      {!importing && (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search contacts"
            placeholderTextColor={Colors.textLight}
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      )}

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
            {selectedContacts.size} of {contacts.length} selected
          </Text>
        </View>
      )}

      {/* Progress UI (shown during import) */}
      {importing && totalSelected > 0 ? (
        <View style={styles.progressContainer}>
          <View style={styles.progressHeader}>
            <Text style={styles.progressTitle}>Importing contacts…</Text>
          </View>
          <Text style={styles.progressSubtext}>
            This can take a while if you have many contacts.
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
            Importing {importedCount} of {totalSelected} selected contacts
          </Text>
        </View>
      ) : null}

      {/* Contacts List */}
      {!importing ? (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {filteredContacts.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={64} color={Colors.textLight} />
              <Text style={styles.emptyStateText}>
                {searchQuery.trim() ? 'No matching contacts' : 'No contacts found'}
              </Text>
            </View>
          ) : (
            filteredContacts.map((contact) => {
              const isSelected = selectedContacts.has(contact.originalIndex);
              const displayInfo = contact.phone || contact.email || 'No contact info';

              return (
                <TouchableOpacity
                  key={contact.originalIndex}
                  style={[
                    styles.contactRow,
                    isSelected && styles.contactRowSelected,
                  ]}
                  onPress={() => toggleContact(contact.originalIndex)}
                  activeOpacity={0.7}
                >
                  <View style={styles.contactCheckbox}>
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

                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>{contact.name}</Text>
                    <Text style={styles.contactDetail}>{displayInfo}</Text>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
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
            onPress={importSelectedContacts}
            disabled={!hasSelection}
            activeOpacity={0.8}
          >
            <Text style={styles.importButtonText}>
              Import Selected ({selectedContacts.size})
            </Text>
          </TouchableOpacity>
        </View>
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchIcon: {
    marginRight: Spacing.xs,
  },
  searchInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
    paddingVertical: Spacing.xs,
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
  },
  emptyStateText: {
    ...Typography.body,
    color: Colors.textLight,
    marginTop: Spacing.md,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  contactRowSelected: {
    backgroundColor: Colors.background,
    borderColor: Colors.primary,
  },
  contactCheckbox: {
    marginRight: Spacing.md,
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
  contactInfo: {
    flex: 1,
  },
  contactName: {
    ...Typography.body,
    color: Colors.textPrimary,
    fontWeight: '500',
    marginBottom: 2,
  },
  contactDetail: {
    ...Typography.small,
    color: Colors.textSecondary,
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

