import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { askRemi, ActiveEntity } from '../services/askRemiService';
import {
  detectEntityFromQuery,
  containsPronouns,
  resolvePronouns,
  checkAmbiguity,
} from '../utils/entityDetection';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

const EXAMPLE_QUESTIONS = [
  "When is my girlfriend's birthday?",
  "What does Madison like to drink?",
  "What reminders do I have this week?",
  "Tell me about my mom's preferences",
];

export default function AskRemiScreen() {
  const navigation = useNavigation();
  const [inputText, setInputText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeEntity, setActiveEntity] = useState<ActiveEntity | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  // Add welcome message on mount
  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        text: "Hi! I'm Remi. Ask me anything about your memories, reminders, or contacts. For example:",
        isUser: false,
        timestamp: new Date(),
      },
    ]);
    // Reset active entity on mount (new session)
    setActiveEntity(null);
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const handleSend = async () => {
    const trimmedQuestion = inputText.trim();
    if (!trimmedQuestion || loading) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      text: trimmedQuestion,
      isUser: true,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputText('');
    setLoading(true);

    try {
      let resolvedQuestion = trimmedQuestion;
      let currentActiveEntity = activeEntity;
      
      // Step 1: Check if query contains pronouns
      const hasPronouns = containsPronouns(trimmedQuestion);
      
      if (hasPronouns && !currentActiveEntity) {
        // Pronouns used but no active entity - ask for clarification
        const clarificationMessage: Message = {
          id: (Date.now() + 1).toString(),
          text: "I'm not sure who you're referring to. Could you tell me the person's name?",
          isUser: false,
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, clarificationMessage]);
        setLoading(false);
        return;
      }
      
      // Step 2: Try to detect entity from query
      const detectedEntity = await detectEntityFromQuery(trimmedQuestion);
      
      if (detectedEntity) {
        // Check for ambiguity (multiple matches)
        const ambiguousMatches = await checkAmbiguity(trimmedQuestion);
        if (ambiguousMatches.length > 1) {
          const names = ambiguousMatches.map(e => e.name).join(', ');
          const clarificationMessage: Message = {
            id: (Date.now() + 1).toString(),
            text: `I found multiple people: ${names}. Who are you referring to?`,
            isUser: false,
            timestamp: new Date(),
          };
          setMessages(prev => [...prev, clarificationMessage]);
          setLoading(false);
          return;
        }
        
        // Set detected entity as active
        currentActiveEntity = detectedEntity;
        setActiveEntity(detectedEntity);
        console.log('👤 Set active entity:', detectedEntity.name);
      }
      
      // Step 3: Resolve pronouns if active entity exists
      if (hasPronouns && currentActiveEntity) {
        resolvedQuestion = resolvePronouns(trimmedQuestion, currentActiveEntity);
        console.log('🔄 Resolved pronouns:', trimmedQuestion, '→', resolvedQuestion);
      }
      
      // Step 4: Query Remi with resolved question and active entity
      const response = await askRemi(resolvedQuestion, currentActiveEntity);

      // Add Remi's response
      const remiMessage: Message = {
        id: (Date.now() + 2).toString(),
        text: response,
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, remiMessage]);
    } catch (error) {
      console.error('❌ Error getting Remi response:', error);
      
      // Add error message
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: 'Sorry, I encountered an error. Please try again.',
        isUser: false,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleExamplePress = (example: string) => {
    setInputText(example);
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
        <View style={styles.headerContent}>
          <Ionicons name="chatbubble-ellipses" size={24} color={Colors.primary} />
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Ask Remi</Text>
            {activeEntity && (
              <Text style={styles.activeEntityBadge} numberOfLines={1}>
                {activeEntity.name}
              </Text>
            )}
          </View>
        </View>
        {activeEntity && (
          <TouchableOpacity
            style={styles.clearEntityButton}
            onPress={() => {
              setActiveEntity(null);
              const clearMessage: Message = {
                id: Date.now().toString(),
                text: `Cleared conversation context. You can now ask about anyone.`,
                isUser: false,
                timestamp: new Date(),
              };
              setMessages(prev => [...prev, clearMessage]);
            }}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close-circle" size={20} color={Colors.textSecondary} />
          </TouchableOpacity>
        )}
        {!activeEntity && <View style={styles.headerPlaceholder} />}
      </View>

      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Messages */}
        <ScrollView
          ref={scrollViewRef}
          style={styles.messagesContainer}
          contentContainerStyle={styles.messagesContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((message) => (
            <View
              key={message.id}
              style={[
                styles.messageBubble,
                message.isUser ? styles.userMessage : styles.remiMessage,
              ]}
            >
              <Text
                style={[
                  styles.messageText,
                  message.isUser ? styles.userMessageText : styles.remiMessageText,
                ]}
              >
                {message.text}
              </Text>
            </View>
          ))}

          {/* Loading indicator */}
          {loading && (
            <View style={[styles.messageBubble, styles.remiMessage]}>
              <ActivityIndicator size="small" color={Colors.primary} />
              <Text style={[styles.messageText, styles.remiMessageText, styles.loadingText]}>
                Remi is thinking...
              </Text>
            </View>
          )}

          {/* Example questions (show only when no messages or first message) */}
          {messages.length <= 1 && (
            <View style={styles.examplesContainer}>
              <Text style={styles.examplesTitle}>Try asking:</Text>
              {EXAMPLE_QUESTIONS.map((example, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.exampleButton}
                  onPress={() => handleExamplePress(example)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="chatbubble-outline" size={16} color={Colors.primary} />
                  <Text style={styles.exampleText}>{example}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Input Area */}
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            placeholder="Ask Remi anything…"
            placeholderTextColor={Colors.textLight}
            value={inputText}
            onChangeText={setInputText}
            multiline
            maxLength={500}
            editable={!loading}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendButton, (!inputText.trim() || loading) && styles.sendButtonDisabled]}
            onPress={handleSend}
            disabled={!inputText.trim() || loading}
            activeOpacity={0.7}
          >
            {loading ? (
              <ActivityIndicator size="small" color={Colors.white} />
            ) : (
              <Ionicons name="send" size={20} color={Colors.white} />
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
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    flex: 1,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    ...Typography.h2,
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  activeEntityBadge: {
    ...Typography.caption,
    color: Colors.primary,
    fontWeight: '500',
    marginTop: 2,
  },
  clearEntityButton: {
    padding: Spacing.xs,
  },
  headerPlaceholder: {
    width: 40,
  },
  keyboardView: {
    flex: 1,
  },
  messagesContainer: {
    flex: 1,
  },
  messagesContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  messageBubble: {
    maxWidth: '80%',
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.md,
  },
  userMessage: {
    alignSelf: 'flex-end',
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  remiMessage: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.background,
    borderBottomLeftRadius: 4,
  },
  messageText: {
    ...Typography.body,
    lineHeight: 20,
  },
  userMessageText: {
    color: Colors.white,
  },
  remiMessageText: {
    color: Colors.textPrimary,
  },
  loadingText: {
    marginTop: Spacing.xs,
    fontStyle: 'italic',
  },
  examplesContainer: {
    marginTop: Spacing.xl,
    paddingTop: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  examplesTitle: {
    ...Typography.caption,
    color: Colors.textSecondary,
    marginBottom: Spacing.md,
    fontWeight: '600',
  },
  exampleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  exampleText: {
    ...Typography.body,
    color: Colors.textPrimary,
    flex: 1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    backgroundColor: Colors.white,
  },
  input: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    maxHeight: 100,
    marginRight: Spacing.sm,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
});

