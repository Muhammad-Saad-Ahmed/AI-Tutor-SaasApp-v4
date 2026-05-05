import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView, Modal } from 'react-native';
import { useStore } from '../store/useStore';
import apiClient from '../api/client';
import { Ionicons } from '@expo/vector-icons';

export const LoginScreen = ({ navigation }: any) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleModalVisible, setGoogleModalVisible] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const setToken = useStore((state) => state.setToken);
  const setUser = useStore((state) => state.setUser);

  // Force clear fields on mount to prevent browser auto-fill
  React.useEffect(() => {
    setEmail('');
    setPassword('');
  }, []);

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }
    
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('username', email);
      params.append('password', password);

      const response = await apiClient.post('/login', params.toString(), {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });

      const { access_token } = response.data;
      await setToken(access_token);
      const profileResponse = await apiClient.get('/profile');
      setUser(profileResponse.data);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Login failed. Please check your credentials.';
      Alert.alert('Login Error', message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    try {
      const response = await apiClient.post('/auth/google');
      const { access_token } = response.data;
      await setToken(access_token);
      const profileResponse = await apiClient.get('/profile');
      setUser(profileResponse.data);
      setGoogleModalVisible(false);
      Alert.alert('Success ✅', 'Neural link authorized via Google Protocol.');
    } catch (error) {
      Alert.alert('Error', 'Google authentication failed.');
    } finally {
      setGoogleLoading(false);
    }
  };

  const getInputStyle = (fieldName: string) => [
    styles.inputContainer,
    focusedField === fieldName && styles.inputContainerFocused
  ];

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <View style={[styles.glowCircle, { top: -50, right: -100, backgroundColor: '#FF00E515' }]} />
      
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#00F2FF" />
        </TouchableOpacity>

        <View style={styles.headerSection}>
          <Text style={styles.title}>WELCOME BACK</Text>
          <Text style={styles.subtitle}>Initialize your learning portal</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <View style={getInputStyle('email')}>
              <Ionicons name="mail-outline" size={20} color={focusedField === 'email' ? '#00F2FF' : '#00F2FF88'} />
              <TextInput
                style={styles.input}
                placeholder="example@gmail.com"
                placeholderTextColor="#888"
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>
          
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>SECURITY KEY</Text>
            <View style={getInputStyle('pass')}>
              <Ionicons name="lock-closed-outline" size={20} color={focusedField === 'pass' ? '#00F2FF' : '#00F2FF88'} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor="#888"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('pass')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#00F2FF88" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleLogin}
            disabled={loading || googleLoading}
          >
            {loading ? <ActivityIndicator color="#0B0E14" /> : <Text style={styles.buttonText}>ACCESS PORTAL</Text>}
          </TouchableOpacity>

          <TouchableOpacity 
            onPress={() => Alert.alert('RECOVERY PROTOCOL', 'Please contact a Super Admin at support@aitutor.com to reset your neural security key.')}
            style={styles.forgotBtn}
          >
            <Text style={styles.forgotText}>FORGOT SECURITY KEY?</Text>
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>SECURE LOGIN</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity 
            style={styles.googleButton} 
            onPress={() => setGoogleModalVisible(true)}
            disabled={loading || googleLoading}
          >
            <Ionicons name="logo-google" size={20} color="#FFFFFF" style={styles.googleIcon} />
            <Text style={styles.googleButtonText}>CONTINUE WITH GOOGLE</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New recruit? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Signup')}>
              <Text style={styles.footerLink}>CREATE ACCOUNT</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* Google Approval Modal Simulation */}
      <Modal
        visible={googleModalVisible}
        transparent={true}
        animationType="slide"
      >
        <View style={styles.modalOverlay}>
          <View style={styles.googleModal}>
            <View style={styles.googleHeader}>
              <Ionicons name="logo-google" size={32} color="#4285F4" />
              <Text style={styles.googleBrand}>Sign in with Google</Text>
            </View>
            
            <View style={styles.googleContent}>
              <Text style={styles.googleTitle}>Choose an account</Text>
              <Text style={styles.googleSubtitle}>to continue to <Text style={{ fontWeight: 'bold' }}>AI-Tutor</Text></Text>
              
              <TouchableOpacity style={styles.googleUserRow} onPress={handleGoogleLogin}>
                <View style={styles.googleAvatar}>
                  <Text style={styles.googleAvatarText}>G</Text>
                </View>
                <View>
                  <Text style={styles.googleUserName}>Google Explorer</Text>
                  <Text style={styles.googleUserEmail}>google_user@gmail.com</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.googleOtherRow}>
                <Ionicons name="person-circle-outline" size={24} color="#5f6368" />
                <Text style={styles.googleOtherText}>Use another account</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.googleFooter}>
              <Text style={styles.googleFooterText}>To continue, Google will share your name, email address, language preference and profile picture with AI-Tutor.</Text>
              <TouchableOpacity onPress={() => setGoogleModalVisible(false)} style={styles.googleCancel}>
                <Text style={styles.googleCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>

            {googleLoading && (
              <View style={styles.googleLoadingOverlay}>
                <ActivityIndicator size="large" color="#4285F4" />
                <Text style={styles.googleLoadingText}>Authorizing...</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0E14' },
  glowCircle: { position: 'absolute', width: 300, height: 300, borderRadius: 150 },
  scrollContent: { paddingHorizontal: 30, paddingTop: 60, paddingBottom: 40 },
  backButton: { marginBottom: 30 },
  headerSection: { marginBottom: 40 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: 2 },
  subtitle: { fontSize: 16, color: '#00F2FF', fontWeight: '600', marginTop: 5 },
  form: { gap: 25 },
  inputWrapper: { gap: 10 },
  label: { fontSize: 11, fontWeight: '800', color: '#FFFFFFCC', letterSpacing: 1.5 },
  inputContainer: {
    height: 60,
    backgroundColor: '#161B22',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#00F2FF33',
  },
  inputContainerFocused: {
    borderColor: '#00F2FF',
    backgroundColor: '#1C2129',
    shadowColor: '#00F2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  input: { flex: 1, fontSize: 16, color: '#FFFFFF', marginLeft: 10 },
  eyeBtn: { padding: 10 },
  button: {
    height: 60,
    backgroundColor: '#00F2FF',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#00F2FF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 5,
  },
  buttonDisabled: { backgroundColor: '#00F2FF55' },
  buttonText: { color: '#0B0E14', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  forgotBtn: { alignSelf: 'center', marginTop: 15 },
  forgotText: { color: '#00F2FF88', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  divider: { flex: 1, height: 1, backgroundColor: '#161B22' },
  dividerText: { marginHorizontal: 15, color: '#444', fontSize: 12, fontWeight: '700', letterSpacing: 1 },
  googleButton: {
    height: 60,
    flexDirection: 'row',
    backgroundColor: 'transparent',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#FFFFFF33',
  },
  googleIcon: { marginRight: 12 },
  googleButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', letterSpacing: 1 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  footerText: { color: '#888', fontSize: 14 },
  footerLink: { color: '#00F2FF', fontSize: 14, fontWeight: 'bold' },
  
  // Google Modal Styles
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.8)', justifyContent: 'center', alignItems: 'center' },
  googleModal: { width: '90%', maxWidth: 400, backgroundColor: '#FFFFFF', borderRadius: 8, padding: 0, overflow: 'hidden' },
  googleHeader: { padding: 24, alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#f1f3f4' },
  googleBrand: { fontSize: 22, fontWeight: '500', color: '#202124', marginTop: 12 },
  googleContent: { padding: 24 },
  googleTitle: { fontSize: 24, color: '#202124', marginBottom: 8, textAlign: 'center' },
  googleSubtitle: { fontSize: 16, color: '#202124', marginBottom: 32, textAlign: 'center' },
  googleUserRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1, borderBottomColor: '#f1f3f4' },
  googleAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#4285F4', justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  googleAvatarText: { color: '#FFF', fontSize: 20, fontWeight: 'bold' },
  googleUserName: { fontSize: 14, fontWeight: '500', color: '#3c4043' },
  googleUserEmail: { fontSize: 12, color: '#5f6368' },
  googleOtherRow: { flexDirection: 'row', alignItems: 'center', padding: 12, marginTop: 8 },
  googleOtherText: { fontSize: 14, color: '#3c4043', marginLeft: 12, fontWeight: '500' },
  googleFooter: { padding: 24, backgroundColor: '#f8f9fa' },
  googleFooterText: { fontSize: 12, color: '#5f6368', lineHeight: 18, marginBottom: 20 },
  googleCancel: { alignSelf: 'flex-end' },
  googleCancelText: { color: '#1a73e8', fontWeight: '500' },
  googleLoadingOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(255,255,255,0.9)', justifyContent: 'center', alignItems: 'center' },
  googleLoadingText: { marginTop: 15, color: '#4285F4', fontWeight: '500' },
});
