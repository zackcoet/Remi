import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  Animated,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';

import { Colors, Spacing, BorderRadius, Typography } from '../constants/colors';
import { Note } from '../types';
import { useApp } from '../context/AppContext';

const CaptureScreen = () => {
  const { addNote } = useApp();
  const [mode, setMode] = useState<'voice' | 'text'>('text');
  const [text, setText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const pulseAnimation = useRef(new Animated.Value(1)).current;
  const recordingAnimation = useRef(new Animated.Value(0)).current;

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnimation, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnimation, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const stopPulseAnimation = () => {
    pulseAnimation.stopAnimation();
    pulseAnimation.setValue(1);
  };

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant microphone permission to record voice notes.');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(recording);
      setIsRecording(true);
      startPulseAnimation();
    } catch (error) {
      console.error('Failed to start recording', error);
      Alert.alert('Error', 'Failed to start recording. Please try again.');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      stopPulseAnimation();
      
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      
      // TODO: Process the audio and create note
      console.log('Recording saved to:', uri);
      
      // Simulate processing
      setIsProcessing(true);
      setTimeout(() => {
        setIsProcessing(false);
        Alert.alert('Success', 'Voice note saved!');
        setRecording(null);
      }, 2000);
      
    } catch (error) {
      console.error('Failed to stop recording', error);
      Alert.alert('Error', 'Failed to stop recording. Please try again.');
    }
  };

  const handleSaveText = async () => {
    if (!text.trim()) {
      Alert.alert('Empty Note', 'Please enter some text before saving.');
      return;
    }

    setIsProcessing(true);
    
    try {
      await addNote(text.trim(), false);
      Alert.alert('Success', 'Text note saved!');
      setText('');
    } catch (error) {
      Alert.alert('Error', 'Failed to save note. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleModeSwitch = (newMode: 'voice' | 'text') => {
    if (isRecording) {
      Alert.alert(
        'Recording in Progress',
        'Please stop the current recording before switching modes.',
        [{ text: 'OK' }]
      );
      return;
    }
    setMode(newMode);
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Mode Selector */}
      <View style={styles.modeSelector}>
        <TouchableOpacity
          style={[styles.modeButton, mode === 'text' && styles.activeModeButton]}
          onPress={() => handleModeSwitch('text')}
        >
          <Ionicons 
            name="text" 
            size={20} 
            color={mode === 'text' ? Colors.white : Colors.textSecondary} 
          />
          <Text style={[
            styles.modeButtonText,
            mode === 'text' && styles.activeModeButtonText
          ]}>
            Text
          </Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.modeButton, mode === 'voice' && styles.activeModeButton]}
          onPress={() => handleModeSwitch('voice')}
        >
          <Ionicons 
            name="mic" 
            size={20} 
            color={mode === 'voice' ? Colors.white : Colors.textSecondary} 
          />
          <Text style={[
            styles.modeButtonText,
            mode === 'voice' && styles.activeModeButtonText
          ]}>
            Voice
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content Area */}
      <View style={styles.contentArea}>
        {mode === 'text' ? (
          <View style={styles.textInputContainer}>
            <TextInput
              style={styles.textInput}
              placeholder="What's on your mind?"
              placeholderTextColor={Colors.textLight}
              value={text}
              onChangeText={setText}
              multiline
              textAlignVertical="top"
              autoFocus
            />
          </View>
        ) : (
          <View style={styles.voiceContainer}>
            <Animated.View style={[
              styles.voiceButton,
              isRecording && { transform: [{ scale: pulseAnimation }] }
            ]}>
              <TouchableOpacity
                style={[
                  styles.recordButton,
                  isRecording && styles.recordingButton
                ]}
                onPress={isRecording ? stopRecording : startRecording}
                disabled={isProcessing}
              >
                <Ionicons 
                  name={isRecording ? "stop" : "mic"} 
                  size={32} 
                  color={Colors.white} 
                />
              </TouchableOpacity>
            </Animated.View>
            
            <Text style={styles.voiceHint}>
              {isRecording 
                ? 'Tap to stop recording...' 
                : 'Tap to start recording'
              }
            </Text>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => {
            if (isRecording) {
              Alert.alert(
                'Cancel Recording',
                'Are you sure you want to cancel this recording?',
                [
                  { text: 'Keep Recording', style: 'cancel' },
                  { 
                    text: 'Cancel', 
                    style: 'destructive',
                    onPress: () => {
                      stopRecording();
                      // Navigate back
                    }
                  },
                ]
              );
            } else {
              // Navigate back
            }
          }}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.saveButton,
            (!text.trim() && mode === 'text') && styles.disabledButton
          ]}
          onPress={mode === 'text' ? handleSaveText : (isRecording ? stopRecording : startRecording)}
          disabled={isProcessing || (mode === 'text' && !text.trim())}
        >
          {isProcessing ? (
            <Text style={styles.saveButtonText}>Processing...</Text>
          ) : (
            <Text style={styles.saveButtonText}>
              {mode === 'text' ? 'Save' : (isRecording ? 'Stop' : 'Record')}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  modeSelector: {
    flexDirection: 'row',
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.lg,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xs,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  modeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
  },
  activeModeButton: {
    backgroundColor: Colors.primary,
  },
  modeButtonText: {
    ...Typography.body,
    color: Colors.textSecondary,
    marginLeft: Spacing.sm,
    fontWeight: '500',
  },
  activeModeButtonText: {
    color: Colors.white,
  },
  contentArea: {
    flex: 1,
    margin: Spacing.lg,
  },
  textInputContainer: {
    flex: 1,
    backgroundColor: Colors.white,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  textInput: {
    flex: 1,
    ...Typography.body,
    color: Colors.textPrimary,
    textAlignVertical: 'top',
  },
  voiceContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  voiceButton: {
    marginBottom: Spacing.lg,
  },
  recordButton: {
    width: 120,
    height: 120,
    borderRadius: BorderRadius.round,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.shadow,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  recordingButton: {
    backgroundColor: Colors.recording,
  },
  voiceHint: {
    ...Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.lg,
    gap: Spacing.md,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  cancelButtonText: {
    ...Typography.body,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  saveButton: {
    flex: 1,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  disabledButton: {
    backgroundColor: Colors.textLight,
  },
  saveButtonText: {
    ...Typography.body,
    color: Colors.white,
    fontWeight: '600',
  },
});

export default CaptureScreen;
