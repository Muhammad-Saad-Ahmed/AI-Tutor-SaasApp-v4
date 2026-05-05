import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Pressable, TextInput, Alert, ActivityIndicator, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import apiClient from '../api/client';

export const ProfileScreen = ({ navigation }: any) => {
  const { user, logout, updateUser, setUser } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [age, setAge] = useState(user?.age?.toString() || '18');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);

  useEffect(() => {
    fetchLatestProfile();
  }, []);

  // Sync local state with store when user changes
  useEffect(() => {
    if (user) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
      setPhone(user.phone_number || '');
    }
  }, [user]);

  const fetchLatestProfile = async () => {
    setFetching(true);
    try {
      const response = await apiClient.get('/profile');
      setUser(response.data);
    } catch (error) {
      console.error("Failed to fetch profile:", error);
    } finally {
      setFetching(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const handleUpdate = async () => {
    setLoading(true);
    try {
      await apiClient.post('/profile/update', {
        full_name: fullName,
        email: email,
        phone_number: phone,
        age: parseInt(age) || 18
      });
      
      updateUser({ full_name: fullName, email, phone_number: phone, age: parseInt(age) || 18 });
      setIsEditing(false);
      Alert.alert('Success ✅', 'Your neural profile has been synchronized.');
    } catch (error: any) {
      Alert.alert('Update Error', error.response?.data?.detail || 'Failed to update profile.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.fullScreenOverlay}>
      <Pressable style={styles.backdrop} onPress={() => navigation.goBack()} />
      
      <View style={styles.windowContainer}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>NEURAL IDENTITY</Text>
          <View style={{ flexDirection: 'row', gap: 15, alignItems: 'center' }}>
            {fetching && <ActivityIndicator size="small" color="#00FFFF" />}
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Ionicons name="close-circle-outline" size={28} color="#00FFFF" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {fetching && !user ? (
            <View style={{ padding: 40, alignItems: 'center', justifyContent: 'center' }}>
              <ActivityIndicator size="large" color="#00FFFF" />
              <Text style={{ color: '#00FFFF', marginTop: 20, fontSize: 10, fontWeight: '900', letterSpacing: 2 }}>SYNCHRONIZING NEURAL DATA...</Text>
            </View>
          ) : (
            <>
              <View style={styles.avatarSection}>
                <View style={styles.avatar}>
                  <Ionicons name="shield-checkmark" size={32} color="#00FFFF" />
                  <View style={styles.avatarGlow} />
                </View>
                <View style={styles.planInfo}>
                  <Text style={styles.planType}>{user?.plan?.toUpperCase() || 'FREE'} PROTOCOL</Text>
                  <Text style={styles.userId}>ID: {user?.id?.toString().padStart(5, '0') || '00000'}</Text>
                </View>
              </View>

              {!isEditing ? (
                <View style={styles.infoForm}>
                  <InfoRow label="AGENT NAME" value={user?.full_name || 'N/A'} />
                  <InfoRow label="COMMUNICATION" value={user?.email || 'N/A'} />
                  <InfoRow label="SECURE NUMBER" value={user?.phone_number || 'N/A'} />
                  <InfoRow label="AGENT AGE" value={user?.age?.toString() || '18'} />
                  
                  <View style={styles.preferenceBox}>
                    <View style={styles.prefRow}>
                      <Ionicons name="school-outline" size={14} color="#00FFFF" />
                      <Text style={styles.prefLabel}>ACTIVE SUBJECT:</Text>
                      <Text style={styles.prefValue}>{user?.preferred_subject || 'General'}</Text>
                    </View>
                    <View style={styles.prefRow}>
                      <Ionicons name="options-outline" size={14} color="#00FFFF" />
                      <Text style={styles.prefLabel}>TUTOR MODE:</Text>
                      <Text style={styles.prefValue}>{user?.tutor_behavior || 'Friendly'}</Text>
                    </View>
                  </View>

                  <TouchableOpacity style={styles.editBtn} onPress={() => setIsEditing(true)}>
                    <Ionicons name="create-outline" size={18} color="#050505" />
                    <Text style={styles.editBtnText}>MODIFY PROFILE</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.editForm}>
                  <Text style={styles.label}>FULL NAME</Text>
                  <TextInput 
                    style={styles.input} 
                    value={fullName} 
                    onChangeText={setFullName} 
                    placeholderTextColor="#444"
                  />
                  
                  <Text style={styles.label}>EMAIL ADDRESS</Text>
                  <TextInput 
                    style={styles.input} 
                    value={email} 
                    onChangeText={setEmail} 
                    autoCapitalize="none"
                    placeholderTextColor="#444"
                  />

                  <Text style={styles.label}>PHONE NUMBER</Text>
                  <TextInput 
                    style={styles.input} 
                    value={phone} 
                    onChangeText={setPhone}
                    placeholderTextColor="#444"
                  />

                  <Text style={styles.label}>AGE</Text>
                  <TextInput 
                    style={styles.input} 
                    value={age} 
                    onChangeText={setAge}
                    keyboardType="numeric"
                    placeholderTextColor="#444"
                  />

                  <View style={styles.actionRow}>
                    <TouchableOpacity style={styles.cancelBtn} onPress={() => setIsEditing(false)}>
                      <Text style={styles.cancelText}>CANCEL</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.saveBtn} onPress={handleUpdate} disabled={loading}>
                      {loading ? <ActivityIndicator size="small" color="#0B0E14" /> : <Text style={styles.saveText}>SYNC</Text>}
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <View style={styles.divider} />

              {!isEditing && user?.is_admin && (
                <TouchableOpacity 
                  style={[styles.menuItem, styles.adminItem]} 
                  onPress={() => {
                    navigation.goBack();
                    navigation.navigate('AdminDashboard');
                  }}
                >
                  <Ionicons name="settings-outline" size={20} color="#00FFFF" />
                  <Text style={[styles.menuText, styles.adminText]}>Admin Command Center</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.menuItem} onPress={() => {
                navigation.goBack();
                navigation.navigate('Subscription');
              }}>
                <Ionicons name="flash-outline" size={20} color="#00FFFF" />
                <Text style={styles.menuText}>Upgrade Neural Plan</Text>
              </TouchableOpacity>

              <TouchableOpacity style={[styles.menuItem, styles.logoutItem]} onPress={handleLogout}>
                <Ionicons name="power-outline" size={20} color="#FF00E5" />
                <Text style={[styles.menuText, styles.logoutText]}>Terminate Session</Text>
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </View>
    </View>
  );
};

const InfoRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.infoRow}>
    <Text style={styles.rowLabel}>{label}</Text>
    <Text style={styles.rowValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  fullScreenOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.85)',
  },
  backdrop: { ...StyleSheet.absoluteFillObject },
  windowContainer: {
    width: '90%',
    maxWidth: 450,
    backgroundColor: '#0B0E14',
    borderRadius: 25,
    padding: 25,
    borderWidth: 1,
    borderColor: '#00FFFF22',
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 25,
  },
  headerTitle: {
    fontSize: 14,
    fontWeight: '900',
    color: '#00FFFF',
    letterSpacing: 2,
  },
  content: { width: '100%' },
  avatarSection: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
    backgroundColor: '#161B22',
    padding: 15,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF0A',
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#050505',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    borderWidth: 1,
    borderColor: '#00FFFF33',
  },
  avatarGlow: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    borderRadius: 30,
    backgroundColor: '#00FFFF',
    opacity: 0.1,
  },
  planInfo: { gap: 4 },
  planType: { color: '#FFFFFF', fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  userId: { color: '#555', fontSize: 10, fontWeight: '700' },
  infoForm: { gap: 15 },
  infoRow: { borderBottomWidth: 1, borderBottomColor: '#FFFFFF0A', paddingBottom: 10 },
  rowLabel: { color: '#555', fontSize: 9, fontWeight: '800', marginBottom: 4, letterSpacing: 1 },
  rowValue: { color: '#E0E0E0', fontSize: 15, fontWeight: '500' },
  preferenceBox: {
    backgroundColor: '#161B22',
    padding: 15,
    borderRadius: 15,
    marginTop: 5,
    gap: 10,
    borderWidth: 1,
    borderColor: '#00FFFF11',
  },
  prefRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prefLabel: { color: '#555', fontSize: 10, fontWeight: '800' },
  prefValue: { color: '#00FFFF', fontSize: 12, fontWeight: '700' },
  editBtn: {
    height: 50,
    backgroundColor: '#00FFFF',
    borderRadius: 15,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    gap: 8,
  },
  editBtnText: { color: '#0B0E14', fontSize: 13, fontWeight: '900' },
  editForm: { gap: 12 },
  label: { color: '#00FFFF', fontSize: 10, fontWeight: '800', marginBottom: 2 },
  input: {
    height: 50,
    backgroundColor: '#161B22',
    borderRadius: 12,
    paddingHorizontal: 15,
    color: '#FFF',
    borderWidth: 1,
    borderColor: '#FFFFFF1A',
  },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 10 },
  cancelBtn: { flex: 1, height: 50, justifyContent: 'center', alignItems: 'center' },
  cancelText: { color: '#555', fontWeight: '800', fontSize: 12 },
  saveBtn: { flex: 2, height: 50, backgroundColor: '#00FFFF', borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  saveText: { color: '#0B0E14', fontWeight: '900', fontSize: 13 },
  divider: { height: 1, backgroundColor: '#FFFFFF0A', marginVertical: 20 },
  menuItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  menuText: { fontSize: 14, color: '#AAA', marginLeft: 12, fontWeight: '600' },
  logoutItem: { marginTop: 5 },
  logoutText: { color: '#FF00E5' },
  adminItem: { borderBottomWidth: 1, borderBottomColor: '#00FFFF22', paddingBottom: 15, marginBottom: 5 },
  adminText: { color: '#00FFFF' },
});

