import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Alert, Dimensions, RefreshControl, Platform, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import apiClient from '../api/client';
import { useStore } from '../store/useStore';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

interface Stats {
  total_users: number;
  pro_users: number;
  total_messages: number;
  revenue: number;
}

interface UserListItem {
  id: number;
  full_name: string;
  email: string;
  is_admin: boolean;
  is_super_admin: boolean;
  plan: string;
  usage: string;
}

export const AdminDashboardScreen = ({ navigation }: any) => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const { user: currentUser } = useStore();

  const fetchData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        apiClient.get('/admin/stats'),
        apiClient.get('/admin/users')
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error("Fetch Error:", error);
      Alert.alert('System Error', 'Failed to synchronize with Neural Command.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleDeleteUser = (userId: number, email: string, isAdmin: boolean) => {
    const isSuperAdmin = currentUser?.is_super_admin;
    
    if (isAdmin && !isSuperAdmin) {
      Alert.alert("ACCESS DENIED", "Only Super Admins can terminate other Administrative agents.");
      return;
    }

    const confirmMessage = `☢️ TERMINATE AGENT\n\nAre you sure you want to permanently wipe all neural data for ${email}?`;

    const proceedWithDeletion = async () => {
      setActionLoading(userId);
      try {
        await apiClient.delete(`/admin/user/${userId}`);
        await fetchData();
        Alert.alert("SUCCESS", "Neural data purged.");
      } catch (error: any) {
        const msg = error.response?.data?.detail || "Access denied or target protected.";
        Alert.alert("ERROR", msg);
      } finally {
        setActionLoading(null);
      }
    };

    if (Platform.OS === 'web') {
      if (window.confirm(confirmMessage)) {
        proceedWithDeletion();
      }
    } else {
      Alert.alert(
        "☢️ TERMINATE AGENT",
        confirmMessage,
        [
          { text: "ABORT", style: "cancel" },
          { text: "CONFIRM WIPE", style: "destructive", onPress: proceedWithDeletion }
        ]
      );
    }
  };

  const handleToggleAdmin = async (targetUser: UserListItem) => {
    if (!currentUser?.is_super_admin) {
      Alert.alert("ACCESS DENIED", "Only Super Admins can modify administrative privileges.");
      return;
    }

    if (targetUser.id === Number(currentUser.id)) {
      Alert.alert("ERROR", "You cannot demote yourself.");
      return;
    }

    setActionLoading(targetUser.id);
    try {
      await apiClient.post(`/admin/toggle-admin/${targetUser.id}`);
      await fetchData();
    } catch (error) {
      const msg = error.response?.data?.detail || "Privilege modification failed.";
      Alert.alert("ERROR", msg);
    } finally {
      setActionLoading(null);
    }
  };

  const handleTogglePlan = async (targetUser: UserListItem) => {
    if (!currentUser?.is_super_admin) {
      Alert.alert("ACCESS DENIED", "Only Super Admins can manually modify agent protocols (plans).");
      return;
    }

    const newPlan = targetUser.plan === 'pro' ? 'free' : 'pro';
    setActionLoading(targetUser.id);
    
    try {
      await apiClient.post('/admin/upgrade-user', { 
        user_email: targetUser.email, 
        plan_type: newPlan 
      });
      await fetchData();
      Alert.alert("PROTOCOL UPDATED", `Agent ${targetUser.email} switched to ${newPlan.toUpperCase()}.`);
    } catch (error: any) {
      Alert.alert("ERROR", error.response?.data?.detail || "Plan modification failed.");
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#00FFFF" />
        <Text style={styles.loadingText}>INITIALIZING COMMAND CENTER...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Visual Depth Glows */}
      <View style={[styles.glow, { top: -200, right: -100, backgroundColor: '#00FFFF10' }]} />
      <View style={[styles.glow, { bottom: -200, left: -100, backgroundColor: '#BD00FF10' }]} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={28} color="#00FFFF" />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerSubtitle}>NEURAL NETWORK</Text>
          <Text style={styles.headerTitle}>COMMAND CENTER</Text>
        </View>
        <View style={styles.statusIndicator}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>LIVE</Text>
        </View>
      </View>

      <ScrollView 
        style={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#00FFFF" />}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Stat Indicators */}
        <View style={styles.mainStatsRow}>
          <View style={styles.revenueCard}>
            <Text style={styles.revenueLabel}>ESTIMATED REVENUE</Text>
            <Text style={styles.revenueValue}>${stats?.revenue}</Text>
            <View style={styles.revenueTrend}>
              <Ionicons name="trending-up" size={14} color="#00FF94" />
              <Text style={styles.trendText}>+12.5%</Text>
            </View>
          </View>
          
          <View style={styles.messagesCard}>
            <Text style={styles.msgLabel}>TOTAL AI TRAFFIC</Text>
            <Text style={styles.msgValue}>{stats?.total_messages}</Text>
            <Text style={styles.msgSub}>MESSAGES</Text>
          </View>
        </View>

        <View style={styles.statsGrid}>
          <SmallStatBox label="TOTAL AGENTS" value={stats?.total_users.toString() || '0'} icon="people" color="#00FFFF" />
          <SmallStatBox label="PRO PROTOCOLS" value={stats?.pro_users.toString() || '0'} icon="star" color="#BD00FF" />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>AGENT DIRECTORY</Text>
          <View style={styles.line} />
        </View>

        {users.map((u) => (
          <View key={u.id} style={[
            styles.userCard, 
            u.is_super_admin && styles.superAdminCard,
            (u.is_admin && !u.is_super_admin) && styles.adminCard
          ]}>
            <View style={styles.userMain}>
              <View style={[
                styles.userAvatar,
                u.is_super_admin && { borderColor: '#00FF94', borderWidth: 2 },
                (u.is_admin && !u.is_super_admin) && { borderColor: '#00FFFF', borderWidth: 2 }
              ]}>
                <Text style={[
                  styles.avatarChar,
                  u.is_super_admin && { color: '#00FF94' }
                ]}>{u.full_name?.charAt(0) || u.email.charAt(0).toUpperCase()}</Text>
              </View>
              <View style={styles.userInfo}>
                <View style={styles.nameRow}>
                  <Text style={[
                    styles.userName,
                    u.is_super_admin && { color: '#00FF94' },
                    (u.is_admin && !u.is_super_admin) && { color: '#00FFFF' }
                  ]}>{u.full_name || 'ANONYMOUS AGENT'}</Text>
                  {u.is_super_admin && <Ionicons name="shield-checkmark" size={14} color="#00FF94" style={{marginLeft: 6}} />}
                  {(u.is_admin && !u.is_super_admin) && <Ionicons name="shield" size={14} color="#00FFFF" style={{marginLeft: 6}} />}
                </View>
                <Text style={styles.userEmail}>{u.email}</Text>
                <View style={styles.badgeRow}>
                  <View style={[styles.badge, u.plan === 'pro' ? styles.proBadge : styles.freeBadge]}>
                    <Text style={styles.badgeText}>{u.plan.toUpperCase()}</Text>
                  </View>
                  {u.is_admin && (
                    <View style={[styles.badge, styles.adminBadge]}>
                      <Text style={styles.badgeText}>ADMIN</Text>
                    </View>
                  )}
                  {u.is_super_admin && (
                    <View style={[styles.badge, styles.superBadge]}>
                      <Text style={styles.badgeText}>SUPER</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            <View style={styles.cardActions}>
              <View style={styles.switchesGroup}>
                <View style={styles.adminToggle}>
                  <Text style={styles.usageLabel}>ADMIN</Text>
                  <Switch 
                    value={u.is_admin} 
                    onValueChange={() => handleToggleAdmin(u)}
                    trackColor={{ false: "#161B22", true: "#00FFFF33" }}
                    thumbColor={u.is_admin ? "#00FFFF" : "#555"}
                    disabled={!currentUser?.is_super_admin || u.is_super_admin || actionLoading === u.id}
                  />
                </View>
                <View style={styles.adminToggle}>
                  <Text style={styles.usageLabel}>PRO</Text>
                  <Switch 
                    value={u.plan === 'pro'} 
                    onValueChange={() => handleTogglePlan(u)}
                    trackColor={{ false: "#161B22", true: "#BD00FF33" }}
                    thumbColor={u.plan === 'pro' ? "#BD00FF" : "#555"}
                    disabled={!currentUser?.is_super_admin || actionLoading === u.id}
                  />
                </View>
              </View>
              
              <View style={styles.actionButtons}>
                <View style={styles.usageContainer}>
                  <Text style={styles.usageLabel}>QUOTA</Text>
                  <Text style={styles.usageValue}>{u.usage}</Text>
                </View>
                <TouchableOpacity 
                  style={[styles.iconBtn, styles.deleteBtn]} 
                  onPress={() => handleDeleteUser(u.id, u.email, u.is_admin)}
                  disabled={actionLoading !== null}
                >
                  {actionLoading === u.id ? <ActivityIndicator size="small" color="#FF00E5" /> : <Ionicons name="trash" size={20} color="#FF00E5" />}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ))}
        
        <View style={{ height: 60 }} />
      </ScrollView>
    </View>
  );
};

const SmallStatBox = ({ label, value, icon, color }: any) => (
  <View style={[styles.smallStatBox, { borderColor: color + '22' }]}>
    <Ionicons name={icon} size={18} color={color} />
    <View>
      <Text style={[styles.smallStatValue, { color }]}>{value}</Text>
      <Text style={styles.smallStatLabel}>{label}</Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#020202' },
  center: { flex: 1, backgroundColor: '#020202', justifyContent: 'center', alignItems: 'center' },
  glow: { position: 'absolute', width: width, height: width, borderRadius: width/2 },
  loadingText: { color: '#00FFFF', fontSize: 10, fontWeight: '900', marginTop: 20, letterSpacing: 2 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 25,
    paddingTop: 60,
    paddingBottom: 25,
    borderBottomWidth: 1,
    borderBottomColor: '#FFFFFF0A',
  },
  backBtn: { marginRight: 20 },
  headerTitleContainer: { flex: 1 },
  headerSubtitle: { color: '#BD00FF', fontSize: 10, fontWeight: '900', letterSpacing: 2 },
  headerTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '900' },
  statusIndicator: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#161B22', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#00FF94', marginRight: 6 },
  statusText: { color: '#00FF94', fontSize: 9, fontWeight: '900' },
  content: { flex: 1, padding: 25 },
  mainStatsRow: { flexDirection: 'row', gap: 15, marginBottom: 15 },
  revenueCard: {
    flex: 1.5,
    backgroundColor: '#161B22',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#00FFFF33',
    justifyContent: 'center',
  },
  revenueLabel: { color: '#00FFFF', fontSize: 9, fontWeight: '900', letterSpacing: 1, marginBottom: 5 },
  revenueValue: { color: '#FFFFFF', fontSize: 32, fontWeight: '900' },
  revenueTrend: { flexDirection: 'row', alignItems: 'center', marginTop: 5 },
  trendText: { color: '#00FF94', fontSize: 10, fontWeight: '800', marginLeft: 4 },
  messagesCard: {
    flex: 1,
    backgroundColor: '#161B22',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#FFFFFF0A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgLabel: { color: '#444', fontSize: 8, fontWeight: '900', letterSpacing: 1, textAlign: 'center' },
  msgValue: { color: '#BD00FF', fontSize: 24, fontWeight: '900', marginVertical: 2 },
  msgSub: { color: '#666', fontSize: 8, fontWeight: '800' },
  statsGrid: { flexDirection: 'row', gap: 15, marginBottom: 40 },
  smallStatBox: {
    flex: 1,
    backgroundColor: '#161B22',
    borderRadius: 18,
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
  },
  smallStatValue: { fontSize: 18, fontWeight: '900' },
  smallStatLabel: { color: '#444', fontSize: 8, fontWeight: '900', letterSpacing: 0.5 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 15, marginBottom: 20 },
  sectionTitle: { color: '#FFFFFF', fontSize: 11, fontWeight: '900', letterSpacing: 2 },
  line: { flex: 1, height: 1, backgroundColor: '#FFFFFF0A' },
  userCard: {
    backgroundColor: '#0A0E14',
    borderRadius: 20,
    padding: 20,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#FFFFFF05',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  superAdminCard: {
    borderColor: '#00FF9444',
    borderWidth: 1.5,
    backgroundColor: '#00FF9405',
    shadowColor: '#00FF94',
    shadowOpacity: 0.1,
    shadowRadius: 15,
  },
  adminCard: {
    borderColor: '#00FFFF44',
    borderWidth: 1.5,
    backgroundColor: '#00FFFF05',
  },
  userMain: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  userAvatar: { width: 45, height: 45, borderRadius: 12, backgroundColor: '#161B22', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: '#FFFFFF1A' },
  avatarChar: { color: '#00FFFF', fontSize: 18, fontWeight: '900' },
  userInfo: { flex: 1, marginLeft: 15, gap: 2 },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  userName: { color: '#FFFFFF', fontSize: 15, fontWeight: '800', letterSpacing: 0.5 },
  userEmail: { color: '#555', fontSize: 11 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  freeBadge: { backgroundColor: '#161B22' },
  proBadge: { backgroundColor: '#BD00FF22', borderWidth: 1, borderColor: '#BD00FF44' },
  adminBadge: { backgroundColor: '#00FFFF11', borderWidth: 1, borderColor: '#00FFFF44' },
  superBadge: { backgroundColor: '#00FF9411', borderWidth: 1, borderColor: '#00FF9444' },
  badgeText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900', letterSpacing: 0.5 },
  cardActions: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#FFFFFF05',
  },
  switchesGroup: { flexDirection: 'row', gap: 20 },
  adminToggle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  usageContainer: { gap: 2, alignItems: 'flex-end', marginRight: 10 },
  usageLabel: { color: '#444', fontSize: 8, fontWeight: '900' },
  usageValue: { color: '#00FF94', fontSize: 12, fontWeight: '900' },
  actionButtons: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: { width: 45, height: 45, borderRadius: 12, justifyContent: 'center', alignItems: 'center', backgroundColor: '#161B22' },
  deleteBtn: { borderWidth: 1, borderColor: '#FF00E522' },
});
