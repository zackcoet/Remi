import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { ParsedEmail } from '../utils/emailParser';
import { ImportSource } from '../screens/UploadImportScreen';

interface EmailPreviewScreenParams {
  email: ParsedEmail & { source?: ImportSource };
  fileName: string;
  source?: ImportSource;
}

export default function EmailPreviewScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const params = (route.params as EmailPreviewScreenParams) || {};
  const { email, fileName, source } = params;

  // Log source context
  React.useEffect(() => {
    console.log('EmailPreviewScreen - Source context:', source || email.source || 'unknown');
  }, [source, email.source]);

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
        <Text style={styles.headerTitle}>Email Preview</Text>
        <View style={styles.headerPlaceholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* File Info */}
        <View style={styles.fileInfoContainer}>
          <Ionicons name="document-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.fileName} numberOfLines={1}>
            {fileName}
          </Text>
        </View>

        {/* Email Metadata */}
        <View style={styles.metadataContainer}>
          <View style={styles.metadataRow}>
            <Text style={styles.metadataLabel}>From:</Text>
            <Text style={styles.metadataValue}>{email.from}</Text>
          </View>
          <View style={styles.metadataRow}>
            <Text style={styles.metadataLabel}>Subject:</Text>
            <Text style={styles.metadataValue}>{email.subject}</Text>
          </View>
          <View style={styles.metadataRow}>
            <Text style={styles.metadataLabel}>Date:</Text>
            <Text style={styles.metadataValue}>{email.date}</Text>
          </View>
        </View>

        {/* Email Body Preview */}
        <View style={styles.bodyContainer}>
          <Text style={styles.bodyLabel}>Preview:</Text>
          <Text style={styles.bodyText}>{email.body}</Text>
        </View>

        {/* Info Note */}
        <View style={styles.infoContainer}>
          <Ionicons name="information-circle-outline" size={20} color={Colors.textSecondary} />
          <Text style={styles.infoText}>
            This is a preview. Full import functionality coming soon.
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
  fileInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.lg,
  },
  fileName: {
    ...Typography.body,
    color: Colors.textPrimary,
    marginLeft: Spacing.sm,
    flex: 1,
  },
  metadataContainer: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  metadataRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  metadataLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '600',
    width: 70,
  },
  metadataValue: {
    ...Typography.body,
    color: Colors.textPrimary,
    flex: 1,
  },
  bodyContainer: {
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  bodyLabel: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  bodyText: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  infoContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.md,
  },
  infoText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontSize: 14,
    marginLeft: Spacing.sm,
    flex: 1,
    lineHeight: 20,
  },
});

