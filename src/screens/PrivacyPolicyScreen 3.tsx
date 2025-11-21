import React from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, Typography } from '../constants/colors';

const PrivacyPolicyScreen = () => {
  const navigation = useNavigation();

  return (
    <View style={styles.container}>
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

Remi Privacy Policy
Effective Date: [Nov 5, 2025]
Last Updated: [Nov 5, 2025]
This Privacy Policy describes how Remi (“Remi,” “we,” “us,” or “our”) collects, uses, discloses, and safeguards Personal Information when you access or use our mobile and web applications, websites, and related services (collectively, the “Services”). By using the Services, you acknowledge you have read and understood this Privacy Policy.
If you do not agree with this Policy, please do not use the Services.
 
1) Who We Are and How to Contact Us
Controller. For purposes of data protection laws, the controller of your Personal Information is:
[Company Legal Name] d/b/a Remi
[Registered Address]
Email: [privacy@yourdomain.com]
(If you are in the EEA/UK, you may also contact our EU/UK representative at [representative@yourdomain.eu].)
If you are a resident of California, the “business” under the California Consumer Privacy Act (as amended by the CPRA) is [Company Legal Name].
 
2) Scope
This Policy applies to Personal Information we process about:
•	Users of the Services;
•	Individuals who communicate with us (e.g., email, in-app support);
•	Visitors to our websites and pages that link to this Policy.
This Policy does not cover the privacy practices of third parties you interact with independently (e.g., app stores, your device manufacturer, other apps or websites).
 
3) Key Definitions
•	Personal Information / Personal Data: Information that identifies, relates to, describes, or could reasonably be linked, directly or indirectly, with a particular individual or household.
•	Sensitive Personal Information: Certain categories of Personal Information afforded heightened protection by law (e.g., precise geolocation, biometric data, health data, contents of communications).
•	Processing: Any operation performed on Personal Information (collection, storage, use, disclosure, deletion, etc.).
 
4) Categories of Personal Information We Collect
We may collect the following categories of Personal Information, depending on how you use the Services:
1.	Account & Profile Data
o	Name, display name, username/handle;
o	Email address, phone number;
o	Authentication credentials (hashed), account settings, preferences (e.g., notification, language, categories).
2.	App Content You Provide
o	Reminders, lists, notes, tags, categories/boards, to-dos, schedules, attachments;
o	Voice entries and related transcripts if you use voice-to-text features;
o	Optional metadata (due dates, priority, labels, relationships between entries).
3.	Device & Technical Data
o	Device identifiers (e.g., IDFA/GAID, device ID), OS type/version, app version;
o	IP address, approximate location inferred from IP, time zone, language;
o	Log data (timestamps, crash reports, diagnostic data, performance metrics).
4.	Usage & Interaction Data
o	Feature usage (e.g., which screens you visit), session duration, clicks/taps/scrolls;
o	In-app actions related to reminders (create, edit, complete), search queries within the app.
5.	Communications
o	Messages you send to support;
o	Feedback, survey responses, beta program communications.
6.	Payment & Commercial Data (if applicable)
o	If we offer paid features: purchase history, subscription status, limited payment metadata (we do not store full card numbers—those are handled by our payment processor).
7.	Location Data (optional)
o	Approximate location via IP for analytics and security;
o	Precise location only if you opt into location-based reminders or features (platform permissions apply).
8.	Contacts/Calendar Data (optional)
o	If you explicitly connect contacts or calendars to power features like scheduling or sharing, we may process limited fields necessary to provide those features.
 
5) Sources of Personal Information
•	Directly from you (account creation, use of the Services, communications).
•	Automatically through your device and interactions with the Services (cookies/SDKs, logs).
•	Third parties (e.g., app stores, single sign-on providers, analytics or crash reporting vendors, payment processors, cloud hosting providers). We receive only what is necessary to operate and improve the Services.
 
6) Why We Use Your Information (Purposes & Legal Bases)
We process Personal Information for the following purposes:
1.	Provide the Services
o	Create and maintain accounts; sync and store reminders, voice notes, and other content; operate core features (Legal bases: Contract necessity; Legitimate interests).
2.	Improve & Personalize
o	Understand feature usage; personalize categories/suggestions; develop new features; maintain performance (Legal bases: Legitimate interests; Consent where required).
3.	Communicate with You
o	Service announcements, transactional messages (e.g., password resets, subscription notices); respond to support (Legal bases: Contract necessity; Legitimate interests).
4.	Security & Fraud Prevention
o	Detect, prevent, and investigate security incidents; protect against malicious activity (Legal bases: Legitimate interests; Legal obligation).
5.	Compliance & Enforcement
o	Comply with applicable laws, enforce Terms of Service, defend legal claims (Legal bases: Legal obligation; Legitimate interests).
6.	Payments & Subscriptions (if applicable)
o	Process payments, manage billing and refunds (Legal bases: Contract necessity; Legitimate interests).
7.	Research & Analytics
o	Aggregate/anonymize data to analyze trends and improve the Services (Legal bases: Legitimate interests; Consent where required).
Where we rely on consent (e.g., for certain cookies/SDKs, precise location, microphone access for voice features, marketing communications in some regions), you can withdraw consent at any time in-app or via your device settings (this will not affect prior lawful processing).
 
7) How We Disclose Information
We may disclose Personal Information to:
•	Service Providers/Processors (bound by contract) that host data, provide analytics, crash reporting, voice-to-text, push notifications, customer support, email delivery, and payment processing (e.g., cloud providers, analytics SDKs, auth providers).
•	Business Partners you explicitly connect or enable (e.g., single sign-on, calendars).
•	Corporate Transactions: In a merger, acquisition, financing, reorganization, bankruptcy, or sale of assets, your information may be transferred subject to this Policy and applicable laws.
•	Legal/Compliance: To comply with law, lawful requests, court orders, or to protect rights, safety, and property of users, the public, or Remi.
•	With Your Direction: When you choose to export/share content.
No Sale / No Cross-Context Behavioral Advertising (CCPA/CPRA). We do not “sell” Personal Information as defined by the CCPA/CPRA, nor do we “share” it for cross-context behavioral advertising. If this changes, we will update this Policy and provide required opt-outs.
Aggregated/De-identified Data. We may disclose aggregated or de-identified data that cannot reasonably be used to identify you.
 
8) Cookies, SDKs, and Similar Technologies
We and our providers use cookies, mobile SDKs, and similar technologies to:
•	Keep you logged in;
•	Remember preferences;
•	Measure usage and performance;
•	Diagnose crashes and improve reliability.
You can manage cookies via your browser. On mobile, you can manage permissions and ad tracking in OS settings. Some features may not function if these are disabled. We do not respond to Do Not Track signals at this time.
 
9) Data Retention
We retain Personal Information for as long as necessary to:
•	Provide and improve the Services;
•	Comply with legal obligations;
•	Resolve disputes;
•	Enforce agreements.
We apply the following general criteria: (i) active account = retain core data; (ii) after account deletion, we typically delete or de-identify data within a reasonable period, subject to backups and legal retention requirements; (iii) logs and diagnostics are kept for shorter, operationally necessary windows. Specific retention periods may vary by data type and legal requirements.
 
10) Security
We implement technical and organizational safeguards designed to protect Personal Information (e.g., encryption in transit, access controls, least-privilege practices). No system is perfectly secure; you are responsible for maintaining the secrecy of your credentials and for controlling access to your devices.
 
11) Children’s Privacy
The Services are not directed to children under the age of 13 (or the age defined by local law). We do not knowingly collect Personal Information from children. If you believe a child has provided Personal Information, contact us at [privacy@yourdomain.com] so we can delete it.
 
12) Your Rights & Choices
Depending on your location, you may have some or all of the following rights:
•	Access: Request confirmation whether we process your Personal Information and obtain a copy.
•	Correction: Request we correct inaccurate or incomplete data.
•	Deletion: Request we delete Personal Information, subject to legal exceptions.
•	Portability: Receive certain Personal Information in a structured, commonly used, machine-readable format.
•	Restriction/Objection: Request we limit processing or object to processing based on legitimate interests or direct marketing.
•	Withdraw Consent: Where processing is based on consent, withdraw at any time.
•	Appeal: If we deny a request, you may have the right to appeal our decision.
•	Non-Discrimination: We will not discriminate against you for exercising your rights.
How to Exercise. Submit requests at [privacy@yourdomain.com]. We may verify your identity and the scope of your request. Authorized agents may submit requests where allowed by law, subject to verification.
 
13) Region-Specific Disclosures
A) EEA/UK
•	Controller: See Section 1.
•	Legal Bases: See Section 6.
•	International Transfers: We may transfer Personal Information outside the EEA/UK (e.g., to the United States). Where we do, we implement appropriate safeguards such as Standard Contractual Clauses or rely on an adequacy decision. Copies or information on such safeguards are available upon request.
•	Lodge a Complaint: You may lodge a complaint with your local supervisory authority (e.g., ICO in the UK, or your EU Data Protection Authority).
B) California (CCPA/CPRA)
•	Categories Collected: Identifiers, commercial information (if paid features), internet activity, geolocation (approximate; precise only with permission), in-app content you provide, and inferences derived from your use for personalization.
•	Sensitive Personal Information: We do not use or disclose Sensitive Personal Information for purposes other than those permitted by Cal. Civ. Code § 1798.121(a).
•	Sale/Share: We do not sell or share Personal Information as defined by the CCPA/CPRA.
•	Retention: See Section 9.
•	Rights: Access, deletion, correction, portability, limit use/disclosure of Sensitive Personal Information, and opt-out of sale/share (not currently applicable). Submit requests at [privacy@yourdomain.com].
C) Virginia, Colorado, Connecticut, Utah, and Similar U.S. Laws
Residents may have rights including access, correction, deletion, portability, and opt-out of targeted advertising, sale, and profiling for decisions with legal/similarly significant effects. We do not engage in sale or targeted advertising as defined in these laws. Requests: [privacy@yourdomain.com].
 
14) Third-Party Services & Links
The Services may contain links to third-party websites or allow you to enable integrations (e.g., sign-in, calendars). We do not control the privacy practices of third parties. Their policies govern your use of their services.
 
15) International Users
If you access the Services from outside the country where our servers are located (currently anticipated to be the United States and/or other jurisdictions where our providers host), your information may be transferred to, stored in, and processed in those countries. By using the Services, you consent to such transfers subject to applicable legal safeguards.
 
16) Automated Decision-Making & Profiling
Remi does not perform automated decision-making that produces legal or similarly significant effects. We may use limited, non-sensitive profiling (e.g., which features you use most) to tailor in-app experience and suggestions.
 
17) Your Responsibilities
You are responsible for the content you submit. Please do not include Personal Information of others without their permission, and avoid uploading sensitive data unless the feature explicitly requires it and you understand the implications.
 
18) Changes to This Policy
We may update this Policy from time to time. The “Last Updated” date reflects the most recent changes. Material changes will be notified through the Services or by other reasonable means. Your continued use of the Services after an update signifies acceptance of the revised Policy.
 
19) How to Control Specific Permissions
•	Microphone (voice-to-text): enable/disable in your device settings.
•	Notifications: manage in-app and OS settings.
•	Location: precise location is opt-in; manage via OS permissions.
•	Contacts/Calendars: opt-in integrations can be disconnected at any time.
Some features may be unavailable if permissions are disabled.
 
20) How to Contact Us
For questions, requests, or complaints about this Policy or our practices:
[Company Legal Name] d/b/a Remi
Email: [privacy@yourdomain.com]
Postal: [Address Line 1], [City, State/Province, ZIP/Postal], [Country]
If EEA/UK: You may also contact our EU/UK representative at [representative@yourdomain.eu] or lodge a complaint with your data protection authority.
 
21) Supplemental Disclosures for Voice Features
If you choose to use voice capture:
•	We access the microphone only while you are actively using voice features and with your permission.
•	Audio may be streamed to speech-to-text providers to produce text entries.
•	We do not retain raw audio beyond what is necessary to transcribe and deliver the requested feature, unless you explicitly save audio as part of your content.
•	Transcripts are stored as part of your reminders/notes consistent with this Policy.
 
22) Data Protection Addendum (For Organizations)
If you are an organization subject to data processing obligations (e.g., EEA/UK), we will, upon request, execute a Data Protection Addendum (DPA) incorporating Standard Contractual Clauses where appropriate and addressing processor obligations for any enterprise features or managed deployments.
 
23) Notice to Residents Where Consent Is Required for Marketing
Where required by law, we will only send direct marketing communications with your consent, and you may opt out at any time by using the unsubscribe link in such communications or contacting [privacy@yourdomain.com].
 
24) Record of Requests
Where legally required, we maintain records of rights requests and our responses. We endeavor to respond within the timelines required by applicable law.



If you have questions about this Privacy Policy, please contact us at:
Email: privacy@remi.app`}
        </Text>
      </ScrollView>
    </View>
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
    paddingTop: 60,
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

