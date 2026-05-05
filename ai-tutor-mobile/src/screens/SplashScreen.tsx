import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useStore } from '../store/useStore';

export const SplashScreen = () => {
  const checkAuth = useStore((state) => state.checkAuth);

  useEffect(() => {
    console.log('SplashScreen mounted');
    const timer = setTimeout(() => {
      checkAuth();
    }, 500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Text style={styles.logoText}>⚡</Text>
        <Text style={styles.title}>AI-Tutor</Text>
      </View>
      <ActivityIndicator size="large" color="#00F2FF" style={styles.loader} />
      <Text style={styles.loadingText}>INITIALIZING SYSTEMS...</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0B0E14',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
  },
  logoText: {
    fontSize: 60,
  },
  title: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 5,
    marginTop: 20,
  },
  loader: {
    marginTop: 40,
  },
  loadingText: {
    color: '#00F2FF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    marginTop: 15,
  },
});
