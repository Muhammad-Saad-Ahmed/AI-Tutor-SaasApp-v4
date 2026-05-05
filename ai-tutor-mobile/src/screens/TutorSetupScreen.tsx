import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert, Dimensions, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import apiClient from '../api/client';

const { width } = Dimensions.get('window');

export const TutorSetupScreen = ({ navigation }: any) => {
  const { user, setUser } = useStore();
  
  const [subject, setSubject] = useState(user?.preferred_subject || '');
  const [behavior, setBehavior] = useState(user?.tutor_behavior || '');
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  
  // Show back button only if user already has a preferred subject (not mandatory setup)
  const canGoBack = user?.preferred_subject && user?.preferred_subject !== 'General';

  const behaviors = [
    { name: 'Friendly', desc: 'Warm, patient & encouraging' },
    { name: 'Strict', desc: 'Firm, fast & highly logical' }
  ];

  const isSubjectValid = subject.trim().length >= 2;

  const handleComplete = async () => {
    if (!isSubjectValid || !behavior) {
      Alert.alert('Incomplete', 'Please type your subject and select a teaching style.');
      return;
    }

    setLoading(true);
    try {
      const response = await apiClient.post('/preferences', {
        preferred_subject: subject.trim(),
        tutor_behavior: behavior
      });
      
      if (user) {
        setUser({ ...user, preferred_subject: subject.trim(), tutor_behavior: behavior });
      }

      // If coming from home, just go back, otherwise reset to home
      if (canGoBack) {
        navigation.goBack();
      } else {
        navigation.reset({
          index: 0,
          routes: [{ name: 'Home' }],
        });
      }
      
    } catch (error: any) {
      console.error("Setup Error:", error);
      const msg = error.response?.data?.detail || 'Failed to initialize AI settings.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={[styles.glow, { top: -100, left: -50, backgroundColor: '#00FFFF10' }]} />
      
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {canGoBack && (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#00FFFF" />
            <Text style={styles.backText}>BACK</Text>
          </TouchableOpacity>
        )}

        <View style={styles.header}>
          <Text style={styles.title}>PERSONALIZE{"\n"}<Text style={styles.cyanText}>YOUR TUTOR</Text></Text>
          <Text style={styles.subtitle}>Tell me exactly what you want to master today.</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>WHAT DO YOU WANT TO LEARN?</Text>
          <View style={[styles.inputContainer, focused && styles.inputFocused, isSubjectValid && styles.inputValid]}>
            <Ionicons name="book-outline" size={20} color={isSubjectValid ? "#00FFFF" : (focused ? "#00FFFF88" : "#444")} />
            <TextInput
              style={styles.input}
              placeholder="e.g. Quantum Physics, Python, Modern History..."
              placeholderTextColor="#444"
              value={subject}
              onChangeText={setSubject}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
            />
            {isSubjectValid && (
              <Ionicons name="checkmark-circle" size={22} color="#00FFFF" style={styles.checkIcon} />
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionLabel}>CHOOSE TEACHING STYLE</Text>
          <View style={{ gap: 12 }}>
            {behaviors.map((item) => (
              <TouchableOpacity 
                key={item.name}
                style={[styles.behaviorCard, behavior === item.name && styles.behaviorActive]}
                onPress={() => setBehavior(item.name)}
                activeOpacity={0.7}
              >
                <View style={styles.behaviorRow}>
                  <Text style={[styles.behaviorName, behavior === item.name && styles.cyanText]}>{item.name.toUpperCase()}</Text>
                  {behavior === item.name && <Ionicons name="checkmark-circle" size={18} color="#00FFFF" />}
                </View>
                <Text style={styles.behaviorDesc}>{item.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity 
          style={[styles.btn, (!isSubjectValid || !behavior) && styles.btnDisabled]}
          onPress={handleComplete}
          disabled={loading || !isSubjectValid || !behavior}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#0B0E14" />
          ) : (
            <Text style={styles.btnText}>UPDATE PREFERENCES</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  glow: { position: 'absolute', width: width, height: width, borderRadius: width/2 },
  content: { padding: 30, justifyContent: 'space-between', paddingVertical: 60 },
  backButton: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 10 },
  backText: { color: '#00FFFF', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  header: { marginBottom: 30 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: 1 },
  cyanText: { color: '#00FFFF' },
  subtitle: { fontSize: 15, color: '#888', marginTop: 10, lineHeight: 22 },
  section: { marginBottom: 30 },
  sectionLabel: { color: '#444', fontSize: 10, fontWeight: '800', letterSpacing: 2, marginBottom: 15 },
  inputContainer: {
    height: 65,
    backgroundColor: '#161B22',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF0A',
  },
  inputFocused: { borderColor: '#00FFFF33', backgroundColor: '#1C2129' },
  inputValid: { borderColor: '#00FFFF44' },
  input: { flex: 1, color: '#FFFFFF', fontSize: 16, marginLeft: 12 },
  checkIcon: { marginLeft: 10 },
  behaviorCard: {
    padding: 20,
    backgroundColor: '#161B22',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#FFFFFF0A',
  },
  behaviorActive: { borderColor: '#00FFFF33', backgroundColor: '#00FFFF0A' },
  behaviorRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 },
  behaviorName: { fontSize: 14, fontWeight: '900', color: '#666', letterSpacing: 1 },
  behaviorDesc: { fontSize: 12, color: '#888' },
  btn: {
    height: 65,
    backgroundColor: '#00FFFF',
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    shadowColor: '#00FFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  btnDisabled: { backgroundColor: '#161B22', elevation: 0 },
  btnText: { color: '#0B0E14', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
});
