import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Spacing, Typography } from '../constants/colors';

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation();

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Privacy Policy</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={true} style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <Text style={styles.text}>
          {`Remi Privacy Policy

Effective Date: Nov 5, 2025
Last Updated: Nov 5, 2025

This Privacy Policy describes how Remi ("Remi," "we," "us," or "our") collects, uses, discloses, and safeguards Personal Information when you access or use our mobile and web applications, websites, and related services (collectively, the "Services"). By using the Services, you acknowledge you have read and understood this Privacy Policy.

If you do not agree with this Policy, please do not use the Services.

1) Who We Are and How to Contact Us

Controller: [Company Legal Name] d/b/a Remi
Email: [privacy@yourdomain.com]

2) Scope

This Policy applies to Personal Information we process about users of our Services, communication senders, and website visitors.

3) Key Definitions

Personal Information / Personal Data: Information that identifies, relates to, describes, or could reasonably be linked to an individual or household.

4) Information We Collect

We may collect the following types of information:
- Personal identifiers (name, email, phone number)
- Device information and identifiers
- Usage data and analytics
- Location data (if permitted)
- User-generated content (notes, reminders, memories)

5) How We Use Your Information

We use the information we collect to:
- Provide and improve our Services
- Send reminders and notifications
- Analyze usage patterns
- Ensure security and prevent fraud
- Comply with legal obligations

6) Information Sharing and Disclosure

We do not sell your personal information. We may share information only:
- With your consent
- To comply with legal obligations
- To protect our rights and safety
- With service providers who assist in our operations

7) Data Security

We implement appropriate technical and organizational measures to protect your personal information against unauthorized access, alteration, disclosure, or destruction.

8) Your Rights

Depending on your location, you may have the right to:
- Access your personal information
- Correct inaccurate data
- Request deletion of your data
- Object to processing
- Data portability
- Withdraw consent

9) Data Retention

We retain your personal information only for as long as necessary to provide our Services and fulfill the purposes described in this Policy.

10) Children's Privacy

Our Services are not intended for children under 13 years of age. We do not knowingly collect personal information from children.

11) Changes to This Policy

We may update this Privacy Policy from time to time. We will notify you of any material changes by posting the new policy on this page and updating the "Last Updated" date.

12) Contact Us

If you have questions about this Privacy Policy, please contact us at:
Email: privacy@remi.app`}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backButton: {
    padding: Spacing.xs,
  },
  title: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  text: {
    ...Typography.body,
    color: Colors.textPrimary,
    lineHeight: 24,
  },
});

export default PrivacyPolicyScreen;
