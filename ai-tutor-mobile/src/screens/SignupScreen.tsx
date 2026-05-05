import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator, ScrollView, Modal } from 'react-native';
import { useStore } from '../store/useStore';
import apiClient from '../api/client';
import { Ionicons } from '@expo/vector-icons';

export const SignupScreen = ({ navigation }: any) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [age, setAge] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleModalVisible, setGoogleModalVisible] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);

  const setToken = useStore((state) => state.setToken);
  const setUser = useStore((state) => state.setUser);

  // Force clear fields with a small delay to override browser autofill
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setFullName('');
      setEmail('');
      setPhoneNumber('');
      setAge('');
      setPassword('');
      setConfirmPassword('');
    }, 150); 
    return () => clearTimeout(timer);
  }, []);

  const validatePassword = (pass: string) => {
    const minLength = pass.length >= 8;
    const hasNumber = /\d/.test(pass);
    const hasSpecial = /[!@#$%^&*(),.?":{}|<>]/.test(pass);
    return minLength && hasNumber && hasSpecial;
  };

  const clearFields = () => {
    setFullName('');
    setEmail('');
    setPhoneNumber('');
    setAge('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSignup = async () => {
    // 1. Strict Validation
    if (!fullName.trim()) {
      Alert.alert('Missing Info', 'Please fill the Full Name field');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Missing Info', 'Please fill the Email Address field');
      return;
    }
    if (!age.trim()) {
      Alert.alert('Missing Info', 'Please fill the Age field');
      return;
    }
    if (!phoneNumber.trim()) {
      Alert.alert('Missing Info', 'Please fill the Comms Number (Phone) field');
      return;
    }
    if (!password) {
      Alert.alert('Missing Info', 'Please fill the Security Key (Password) field');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Error', 'Security keys do not match');
      return;
    }
    
    if (!validatePassword(password)) {
      Alert.alert('Weak Security', 'Your key must be at least 8 characters long and contain at least one digit and one special character.');
      return;
    }

    setLoading(true);
    try {
      await apiClient.post('/signup', {
        full_name: fullName.trim(),
        email: email.trim(),
        phone_number: phoneNumber.trim(),
        age: parseInt(age) || 18,
        password,
      });

      // 2. Clear fields on Success
      clearFields();

      Alert.alert('Data Saved! ✅', 'Account registered and you are subscribed to the FREE plan. Welcome to the future of learning.', [
        { text: 'ENTER PORTAL', onPress: () => navigation.navigate('Login') }
      ]);
    } catch (error: any) {
      const message = error.response?.data?.detail || 'Registration failed. System reboot required.';
      Alert.alert('Signup Error', message);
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
      Alert.alert('Success ✅', 'Access Granted via Google Protocol!');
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
      <View style={[styles.glowCircle, { bottom: -50, left: -100, backgroundColor: '#00F2FF15' }]} />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FF00E5" />
        </TouchableOpacity>

        <View style={styles.headerSection}>
          <Text style={styles.title}>NEW RECRUIT</Text>
          <Text style={styles.subtitle}>Create your AI learning identity</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>FULL NAME</Text>
            <View style={getInputStyle('name')}>
              <Ionicons name="person-outline" size={20} color={focusedField === 'name' ? '#FF00E5' : '#FF00E588'} />
              <TextInput
                style={styles.input}
                placeholder="Agent Name"
                placeholderTextColor="#888"
                value={fullName}
                autoComplete="off"
                onChangeText={setFullName}
                onFocus={() => setFocusedField('name')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>EMAIL ADDRESS</Text>
            <View style={getInputStyle('email')}>
              <Ionicons name="mail-outline" size={20} color={focusedField === 'email' ? '#FF00E5' : '#FF00E588'} />
              <TextInput
                style={styles.input}
                placeholder="example@gmail.com"
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="off"
                textContentType="none"
                placeholderTextColor="#888"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>AGE</Text>
            <View style={getInputStyle('age')}>
              <Ionicons name="calendar-outline" size={20} color={focusedField === 'age' ? '#FF00E5' : '#FF00E588'} />
              <TextInput
                style={styles.input}
                placeholder="Your Age (e.g. 18)"
                keyboardType="numeric"
                autoComplete="off"
                textContentType="none"
                placeholderTextColor="#888"
                value={age}
                onChangeText={setAge}
                onFocus={() => setFocusedField('age')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>COMMS NUMBER</Text>
            <View style={getInputStyle('phone')}>
              <Ionicons name="call-outline" size={20} color={focusedField === 'phone' ? '#FF00E5' : '#FF00E588'} />
              <TextInput
                style={styles.input}
                placeholder="+92 300 1234567"
                keyboardType="phone-pad"
                autoComplete="off"
                placeholderTextColor="#888"
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                onFocus={() => setFocusedField('phone')}
                onBlur={() => setFocusedField(null)}
              />
            </View>
          </View>
          
          <View style={styles.inputWrapper}>
            <Text style={styles.label}>SECURITY KEY</Text>
            <View style={getInputStyle('pass')}>
              <Ionicons name="lock-closed-outline" size={20} color={focusedField === 'pass' ? '#FF00E5' : '#FF00E588'} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
                autoComplete="new-password"
                textContentType="none"
                placeholderTextColor="#888"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('pass')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#FF00E588" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputWrapper}>
            <Text style={styles.label}>VERIFY KEY</Text>
            <View style={getInputStyle('confirm')}>
              <Ionicons name="shield-checkmark-outline" size={20} color={focusedField === 'confirm' ? '#FF00E5' : '#FF00E588'} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                secureTextEntry={!showPassword}
                autoComplete="off"
                textContentType="none"
                placeholderTextColor="#888"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onFocus={() => setFocusedField('confirm')}
                onBlur={() => setFocusedField(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
                <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={20} color="#FF00E588" />
              </TouchableOpacity>
            </View>
          </View>

          <TouchableOpacity 
            style={[styles.button, loading && styles.buttonDisabled]} 
            onPress={handleSignup}
            disabled={loading || googleLoading}
          >
            {loading ? <ActivityIndicator color="#0B0E14" /> : <Text style={styles.buttonText}>INITIALIZE ACCOUNT</Text>}
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.divider} />
            <Text style={styles.dividerText}>OR QUICK SIGNUP</Text>
            <View style={styles.divider} />
          </View>

          <TouchableOpacity 
            style={[styles.googleButton, googleLoading && { opacity: 0.7 }]} 
            onPress={() => setGoogleModalVisible(true)}
            disabled={loading || googleLoading}
          >
            <Ionicons name="logo-google" size={20} color="#FFFFFF" style={styles.googleIcon} />
            <Text style={styles.googleButtonText}>SIGNUP WITH GOOGLE</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already registered? </Text>
            <TouchableOpacity onPress={() => navigation.navigate('Login')}>
              <Text style={styles.footerLink}>LOGIN</Text>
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
              <Text style={styles.googleBrand}>Sign up with Google</Text>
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
                <Text style={styles.googleLoadingText}>Creating account...</Text>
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
  backButton: { marginBottom: 20 },
  headerSection: { marginBottom: 32 },
  title: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: 2 },
  subtitle: { fontSize: 16, color: '#FF00E5', fontWeight: '600', marginTop: 5 },
  form: { gap: 20 },
  inputWrapper: { gap: 8 },
  label: { fontSize: 11, fontWeight: '800', color: '#FFFFFFCC', letterSpacing: 1.5 },
  inputContainer: {
    height: 55,
    backgroundColor: '#161B22',
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#FF00E533',
  },
  inputContainerFocused: {
    borderColor: '#FF00E5',
    backgroundColor: '#1C2129',
    shadowColor: '#FF00E5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  input: { flex: 1, fontSize: 16, color: '#FFFFFF', marginLeft: 10 },
  eyeBtn: { padding: 10 },
  button: {
    height: 60,
    backgroundColor: '#FF00E5',
    borderRadius: 15,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
    shadowColor: '#FF00E5',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
    elevation: 8,
  },
  buttonDisabled: { backgroundColor: '#FF00E555' },
  buttonText: { color: '#0B0E14', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  divider: { flex: 1, height: 1, backgroundColor: '#161B22' },
  dividerText: { marginHorizontal: 15, color: '#444', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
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
  footerLink: { color: '#FF00E5', fontSize: 14, fontWeight: 'bold' },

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
