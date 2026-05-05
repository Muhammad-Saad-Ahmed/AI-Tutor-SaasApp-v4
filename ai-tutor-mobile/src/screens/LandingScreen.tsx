import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

export const LandingScreen = ({ navigation }: any) => {
  return (
    <View style={styles.container}>
      {/* Dynamic Background Mesh */}
      <View style={[styles.glow, { top: -100, right: -50, backgroundColor: '#00FFFF15' }]} />
      <View style={[styles.glow, { bottom: -100, left: -50, backgroundColor: '#BD00FF15' }]} />

      <View style={styles.content}>
        <View style={styles.topSection}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>v2.0 CORE</Text>
          </View>
          <Text style={styles.heroTitle}>MASTER ANY{"\n"}<Text style={styles.cyanText}>SUBJECT</Text> WITH AI-TUTOR</Text>
          <Text style={styles.heroSubtitle}>The world's first persistent Socratic AI Tutor. Experience learning that remembers you.</Text>
        </View>

        <View style={styles.statsContainer}>
          <StatBox count="99%" label="Accuracy" />
          <StatBox count="24/7" label="Availability" />
          <StatBox count="50+" label="Subjects" />
        </View>

        <View style={styles.actionContainer}>
          <TouchableOpacity 
            style={styles.mainButton}
            onPress={() => navigation.navigate('Signup')}
          >
            <Text style={styles.mainButtonText}>INITIALIZE LEARNING</Text>
            <Ionicons name="chevron-forward" size={20} color="#050505" />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.loginLink}
            onPress={() => navigation.navigate('Login')}
          >
            <Text style={styles.loginLinkText}>ALREADY REGISTERED? <Text style={styles.whiteText}>LOGIN</Text></Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const StatBox = ({ count, label }: { count: string, label: string }) => (
  <View style={styles.statBox}>
    <Text style={styles.statCount}>{count}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  glow: { position: 'absolute', width: width, height: width, borderRadius: width/2 },
  content: { flex: 1, padding: 30, justifyContent: 'space-between', paddingVertical: 80 },
  topSection: { marginTop: 20 },
  badge: {
    backgroundColor: '#FFFFFF0A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 25,
    borderWidth: 1,
    borderColor: '#FFFFFF1A',
  },
  badgeText: { color: '#00FFFF', fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  heroTitle: {
    fontSize: 44,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 52,
    letterSpacing: -1,
  },
  cyanText: { color: '#00FFFF', textShadowColor: '#00FFFF55', textShadowRadius: 15 },
  heroSubtitle: {
    fontSize: 16,
    color: '#888',
    marginTop: 20,
    lineHeight: 26,
    maxWidth: '90%',
  },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 40 },
  statBox: { flex: 1 },
  statCount: { color: '#FFFFFF', fontSize: 24, fontWeight: '800' },
  statLabel: { color: '#444', fontSize: 12, fontWeight: '700', marginTop: 4, letterSpacing: 1 },
  actionContainer: { gap: 20 },
  mainButton: {
    backgroundColor: '#00FFFF',
    height: 70,
    borderRadius: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00FFFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  mainButtonText: { color: '#050505', fontSize: 16, fontWeight: '900', letterSpacing: 1, marginRight: 10 },
  loginLink: { alignSelf: 'center' },
  loginLinkText: { color: '#666', fontSize: 13, fontWeight: '700', letterSpacing: 1 },
  whiteText: { color: '#FFFFFF' },
});
