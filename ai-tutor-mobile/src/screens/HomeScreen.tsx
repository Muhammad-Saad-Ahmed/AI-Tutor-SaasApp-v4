import React, { useState, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, ScrollView, Alert, KeyboardAvoidingView, Platform, Dimensions, Share } from 'react-native';
import { useStore } from '../store/useStore';
import apiClient from '../api/client';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

const MessageSkeleton = () => (
  <View style={[styles.messageBubble, styles.assistantBubble, { width: '80%', opacity: 0.6 }]}>
    <View style={styles.aiBadge}>
      <Text style={styles.aiBadgeText}>THINKING...</Text>
    </View>
    <View style={styles.skeletonLineShort} />
    <View style={styles.skeletonLineLong} />
    <View style={styles.skeletonLineMedium} />
  </View>
);

export const HomeScreen = ({ navigation }: any) => {
  const { user, usageCount, usageLimit, incrementUsage } = useStore();
  
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState(user?.preferred_subject || 'General');
  const [learningAge, setLearningAge] = useState<number | undefined>(undefined);
  const scrollViewRef = useRef<ScrollView>(null);

  const isLimitReached = usageCount >= usageLimit && user?.plan !== 'pro';

  const handleAsk = async (customQuestion?: string) => {
    const query = customQuestion || question.trim();
    if (!query) return;
    
    if (isLimitReached) {
      navigation.navigate('Subscription');
      return;
    }

    if (!customQuestion) {
      const userMessage: Message = { role: 'user', content: query };
      setMessages(prev => [...prev, userMessage]);
      setQuestion('');
    }
    
    setLoading(true);
    
    try {
      const response = await apiClient.get('/ask', {
        params: { 
          q: query, 
          subject: selectedSubject,
          learning_mode_age: learningAge 
        }
      });
      
      const aiMessage: Message = { role: 'assistant', content: response.data.answer };
      setMessages(prev => [...prev, aiMessage]);
      incrementUsage();
    } catch (error: any) {
      const errorText = error.response?.data?.detail || 'SYSTEM ERROR: Connection to AI Brain lost. Please retry.';
      const errorMessage: Message = { role: 'assistant', content: errorText };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      setTimeout(() => scrollViewRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  const handleCopy = async (text: string) => {
    await Clipboard.setStringAsync(text);
    Alert.alert('Copied', 'Response copied to neural clipboard.');
  };

  const handleShare = async (text: string) => {
    try {
      await Share.share({ message: text });
    } catch (error) {
      console.error('Sharing failed:', error);
    }
  };

  const handleRegenerate = () => {
    const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMsg) {
      handleAsk(lastUserMsg.content);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
      {/* Mesh Background Glows */}
      <View style={[styles.meshGlow, { top: 0, left: 0, backgroundColor: '#BD00FF15' }]} />
      <View style={[styles.meshGlow, { bottom: 0, right: 0, backgroundColor: '#00FFFF10' }]} />

      <View style={styles.header}>
        <View>
          <Text style={styles.headerSubtitle}>AI-TUTOR</Text>
          <Text style={styles.headerTitle}>Active Session</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Profile')} style={styles.profileButton}>
          <View style={styles.profileGlow} />
          <Ionicons name="person" size={20} color="#00FFFF" />
        </TouchableOpacity>
      </View>

      <View style={styles.subjectContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.subjectScroll}>
          <TouchableOpacity 
            style={[styles.subjectChip, selectedSubject === (user?.preferred_subject || 'General') && styles.subjectChipActive]}
            onPress={() => setSelectedSubject(user?.preferred_subject || 'General')}
          >
            <Text style={[styles.subjectText, selectedSubject === (user?.preferred_subject || 'General') && styles.subjectTextActive]}>
              {user?.preferred_subject || 'General'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.addSubjectChip}
            onPress={() => navigation.navigate('TutorSetup')}
          >
            <Ionicons name="settings-outline" size={16} color="#00FFFF" />
            <Text style={styles.addSubjectText}>CONFIG</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView 
        ref={scrollViewRef}
        style={styles.chatContent} 
        contentContainerStyle={styles.chatScroll}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
      >
        {messages.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="hardware-chip" size={40} color="#00FFFF" />
            </View>
            <Text style={styles.emptyTitle}>Neural Link Established</Text>
            <Text style={styles.emptyText}>I am ready to assist your learning. Ask any question to begin.</Text>
          </View>
        ) : (
          messages.map((msg, index) => (
            <View 
              key={index} 
              style={[styles.messageBubble, msg.role === 'user' ? styles.userBubble : styles.assistantBubble]}
            >
              {msg.role === 'assistant' && (
                <View style={styles.messageHeader}>
                  <View style={styles.aiBadge}>
                    <Text style={styles.aiBadgeText}>AI TUTOR</Text>
                  </View>
                  <View style={styles.messageActions}>
                    <TouchableOpacity onPress={() => handleCopy(msg.content)} style={styles.actionIcon}>
                      <Ionicons name="copy-outline" size={16} color="#00FFFF" />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => handleShare(msg.content)} style={styles.actionIcon}>
                      <Ionicons name="share-social-outline" size={16} color="#00FFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}
              <Text style={[styles.messageText, msg.role === 'user' ? styles.userText : styles.assistantText]}>
                {msg.content}
              </Text>
              
              {msg.role === 'assistant' && index === messages.length - 1 && !loading && (
                <TouchableOpacity onPress={handleRegenerate} style={styles.regenerateButton}>
                  <Ionicons name="refresh" size={14} color="#00FFFF88" />
                  <Text style={styles.regenerateText}>REGENERATE</Text>
                </TouchableOpacity>
              )}
            </View>
          ))
        )}
        {loading && <MessageSkeleton />}
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.usageBarContainer}>
          <View style={styles.usageBarInfo}>
            <Text style={styles.usageLabel}>DAILY QUOTA</Text>
            <Text style={styles.usageValue}>{user?.plan === 'pro' ? 'UNLIMITED' : `${usageCount}/${usageLimit}`}</Text>
          </View>
          <View style={styles.usageBarBg}>
            <LinearGradient
              colors={['#00FF94', '#00FFFF']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={[styles.usageBarFill, { width: user?.plan === 'pro' ? '100%' : `${(usageCount/usageLimit)*100}%` }]}
            />
          </View>
        </View>

        <View style={styles.inputSection}>
          <View style={styles.inputWrapper}>
            <TextInput
              style={styles.input}
              placeholder={isLimitReached ? "SYSTEM LOCKED: UPGRADE REQUIRED" : "Type your query..."}
              placeholderTextColor="#444"
              value={question}
              onChangeText={setQuestion}
              editable={!isLimitReached}
              multiline
            />
          </View>
          <TouchableOpacity 
            style={[styles.sendButton, (!question.trim() || isLimitReached) && styles.sendButtonDisabled]} 
            onPress={() => handleAsk()}
            disabled={!question.trim() || loading || isLimitReached}
          >
            <Ionicons name="send" size={20} color={!question.trim() || isLimitReached ? "#00FFFF44" : "#FFFFFF"} />
          </TouchableOpacity>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  meshGlow: { position: 'absolute', width: width, height: 400, borderRadius: width/2 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingTop: 60,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF0A',
  },
  headerSubtitle: { color: '#00FFFF', fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  headerTitle: { color: '#FFFFFF', fontSize: 24, fontWeight: '900' },
  profileButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#161B22',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#00FFFF33',
  },
  profileGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 22.5,
    backgroundColor: '#00FFFF',
    opacity: 0.1,
  },
  subjectContainer: { paddingVertical: 5 },
  subjectScroll: { paddingHorizontal: 20 },
  subjectChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#FFFFFF1A',
    backgroundColor: '#FFFFFF05',
  },
  subjectChipActive: {
    backgroundColor: '#BD00FF22',
    borderColor: '#BD00FF',
  },
  subjectText: { color: '#AAAAAA', fontWeight: '700', fontSize: 13, letterSpacing: 0.5 },
  subjectTextActive: { color: '#FFFFFF' },
  addSubjectChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#00FFFF88',
    backgroundColor: '#00FFFF15',
    gap: 5,
  },
  addSubjectText: { color: '#00FFFF', fontWeight: '900', fontSize: 11, letterSpacing: 1 },
  chatContent: { flex: 1 },
  chatScroll: { padding: 20, paddingBottom: 40 },
  messageBubble: { padding: 16, borderRadius: 20, marginBottom: 15, maxWidth: '85%' },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#BD00FF',
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#1C2129',
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: '#00FFFF44',
  },
  messageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  messageActions: { flexDirection: 'row', gap: 10 },
  actionIcon: { padding: 2 },
  aiBadge: {
    backgroundColor: '#00FFFF33',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#00FFFF',
  },
  aiBadgeText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900', letterSpacing: 1 },
  messageText: { fontSize: 15, lineHeight: 22 },
  userText: { color: '#FFFFFF', fontWeight: '600' },
  assistantText: { color: '#FFFFFF' },
  regenerateButton: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 12, borderTopWidth: 1, borderTopColor: '#FFFFFF11', paddingTop: 8 },
  regenerateText: { color: '#00FFFF88', fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  emptyState: { alignItems: 'center', marginTop: 100, paddingHorizontal: 40 },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#00FFFF1A',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#00FFFF88',
  },
  emptyTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900', marginBottom: 10 },
  emptyText: { color: '#AAAAAA', textAlign: 'center', lineHeight: 22 },
  
  // Skeletons
  skeletonLineShort: { height: 10, width: '40%', backgroundColor: '#FFFFFF11', borderRadius: 5, marginBottom: 8 },
  skeletonLineLong: { height: 10, width: '90%', backgroundColor: '#FFFFFF11', borderRadius: 5, marginBottom: 8 },
  skeletonLineMedium: { height: 10, width: '70%', backgroundColor: '#FFFFFF11', borderRadius: 5 },

  footer: {
    padding: 20,
    backgroundColor: '#050505',
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF1A',
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  usageBarContainer: { marginBottom: 15 },
  usageBarInfo: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  usageLabel: { color: '#888', fontSize: 10, fontWeight: '800', letterSpacing: 1 },
  usageValue: { color: '#00FF94', fontSize: 10, fontWeight: '900' },
  usageBarBg: { height: 4, backgroundColor: '#161B22', borderRadius: 2, overflow: 'hidden' },
  usageBarFill: { height: '100%', borderRadius: 2 },
  
  inputSection: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  inputWrapper: {
    flex: 1,
    backgroundColor: '#1C2129',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#FFFFFF33',
    paddingHorizontal: 15,
    minHeight: 54,
    justifyContent: 'center',
  },
  input: { color: '#FFFFFF', fontSize: 15, paddingVertical: 12 },
  sendButton: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: '#00FFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: { backgroundColor: '#161B22', borderWidth: 1, borderColor: '#FFFFFF1A' },
});
