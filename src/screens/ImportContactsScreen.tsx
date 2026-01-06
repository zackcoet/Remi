import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Contacts from 'expo-contacts';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { ContactsService } from '../services/contactsService';
import { normalizeEntityName } from '../utils/entityNormalization';

interface ImportedContact {
  name: string;
  phone?: string;
  email?: string;
}

export default function ImportContactsScreen() {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(false);

  const requestPermission = async (): Promise<boolean> => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('❌ Error requesting contacts permission:', error);
      return false;
    }
  };

  const checkPermission = async (): Promise<boolean> => {
    try {
      const { status } = await Contacts.getPermissionsAsync();
      return status === 'granted';
    } catch (error) {
      console.error('❌ Error checking contacts permission:', error);
      return false;
    }
  };

  const normalizeContact = (contact: Contacts.Contact): ImportedContact | null => {
    // Combine first and last name
    const firstName = contact.firstName || '';
    const lastName = contact.lastName || '';
    const fullName = `${firstName} ${lastName}`.trim();
    
    if (!fullName) {
      return null; // Skip contacts without names
    }

    // Get first phone number if available
    const phone = contact.phoneNumbers && contact.phoneNumbers.length > 0
      ? contact.phoneNumbers[0].number
      : undefined;

    // Get first email if available
    const email = contact.emails && contact.emails.length > 0
      ? contact.emails[0].email
      : undefined;

    return {
      name: fullName,
      phone,
      email,
    };
  };


  const importContacts = async () => {
    try {
      setLoading(true);

      // Check permission
      let hasPermission = await checkPermission();
      
      if (!hasPermission) {
        // Request permission
        hasPermission = await requestPermission();
        
        if (!hasPermission) {
          Alert.alert(
            'Permission Required',
            'Remi needs access to your contacts to import them. Please enable contacts permission in your device settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => {
                // User can manually open settings
                Alert.alert('Settings', 'Please go to Settings > Remi > Contacts and enable access.');
              }},
            ]
          );
          setLoading(false);
          return;
        }
      }

      // Fetch contacts
      setLoading(true);
      const { data } = await Contacts.getContactsAsync({
        fields: [
          Contacts.Fields.FirstName,
          Contacts.Fields.LastName,
          Contacts.Fields.PhoneNumbers,
          Contacts.Fields.Emails,
        ],
      });

      if (!data || data.length === 0) {
        Alert.alert(
          'No Contacts',
          'No contacts found on your device.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
        setLoading(false);
        return;
      }

      console.log(`📱 Found ${data.length} contacts on device`);

      // Normalize contacts
      const normalizedContacts: ImportedContact[] = [];
      for (const contact of data) {
        const normalized = normalizeContact(contact);
        if (normalized) {
          normalizedContacts.push(normalized);
        }
      }

      console.log(`✅ Normalized ${normalizedContacts.length} contacts`);

      // Navigate to preview screen instead of importing directly
      setLoading(false);
      navigation.navigate('ImportContactsPreview' as never, {
        contacts: normalizedContacts,
      } as never);
    } catch (error) {
      console.error('❌ Error loading contacts:', error);
      Alert.alert(
        'Error',
        'Failed to load contacts. Please try again.',
        [{ text: 'OK' }]
      );
      setLoading(false);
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
        <Text style={styles.headerTitle}>Import Contacts</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Description */}
        <View style={styles.descriptionContainer}>
          <Ionicons name="people-outline" size={48} color={Colors.primary} style={styles.icon} />
          <Text style={styles.title}>Bring people from your phone into Remi</Text>
          <Text style={styles.description}>
            Import your device contacts to quickly access people's information and preferences in Remi.
          </Text>
        </View>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.infoText}>
            Contacts are stored separately from memories. They serve as identity references and won't create any memories automatically.
          </Text>
        </View>

        {/* Import Button */}
        <TouchableOpacity
          style={[styles.importButton, loading && styles.importButtonDisabled]}
          onPress={importContacts}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <View style={styles.buttonContent}>
              <ActivityIndicator size="small" color={Colors.white} style={styles.buttonSpinner} />
              <Text style={styles.importButtonText}>Loading contacts...</Text>
            </View>
          ) : (
            <Text style={styles.importButtonText}>Import Contacts</Text>
          )}
        </TouchableOpacity>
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
    paddingBottom: Spacing.xxl,
  },
  descriptionContainer: {
    alignItems: 'center',
    marginBottom: Spacing.xl,
    marginTop: Spacing.lg,
  },
  icon: {
    marginBottom: Spacing.md,
  },
  title: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  infoText: {
    ...Typography.small,
    color: Colors.textSecondary,
    flex: 1,
    marginLeft: Spacing.xs,
    lineHeight: 18,
  },
  importButton: {
    backgroundColor: Colors.primary,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  importButtonDisabled: {
    opacity: 0.6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonSpinner: {
    marginRight: Spacing.xs,
  },
  importButtonText: {
    ...Typography.button,
    color: Colors.white,
    fontWeight: '600',
  },
});

