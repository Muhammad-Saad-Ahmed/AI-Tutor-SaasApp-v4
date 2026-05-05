import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store/useStore';
import apiClient from '../api/client';
import * as IAP from 'react-native-iap';

const subscriptionSkus = Platform.select({
  android: ['ai_tutor_pro_monthly'],
  ios: ['ai_tutor_pro_monthly'],
}) || [];

export const SubscriptionScreen = ({ navigation }: any) => {
  const [loading, setLoading] = useState(false);
  const [products, setProducts] = useState<IAP.Subscription[]>([]);
  const { user, setUser } = useStore();

  useEffect(() => {
    const initIAP = async () => {
      try {
        await IAP.initConnection();
        if (Platform.OS === 'android') {
          await IAP.flushFailedPurchasesCachedAsPendingAndroid();
        }
        const subs = await IAP.getSubscriptions({ skus: subscriptionSkus });
        setProducts(subs);
      } catch (err) {
        console.warn('IAP Init Error:', err);
      }
    };

    initIAP();

    const purchaseUpdateSubscription = IAP.purchaseUpdatedListener(async (purchase: IAP.Puchase) => {
      const receipt = purchase.transactionReceipt;
      if (receipt) {
        try {
          // Verify with backend
          const response = await apiClient.post('/verify-payment', {
            purchase_token: purchase.purchaseToken,
            product_id: purchase.productId,
            package_name: purchase.packageNameAndroid, // For Android
          });

          await IAP.finishTransaction({ purchase, isConsumable: false });
          
          if (user) {
            setUser({ ...user, plan: 'pro' });
          }

          Alert.alert('Success! 🎉', 'Your account has been upgraded to PRO!');
          navigation.goBack();
        } catch (error) {
          Alert.alert('Verification Failed', 'Could not verify your purchase. Please contact support.');
        }
      }
    });

    const purchaseErrorSubscription = IAP.purchaseErrorListener((error: IAP.PurchaseError) => {
      console.warn('Purchase Error:', error);
      if (error.code !== 'E_USER_CANCELLED') {
        Alert.alert('Purchase Error', error.message);
      }
    });

    return () => {
      purchaseUpdateSubscription.remove();
      purchaseErrorSubscription.remove();
      IAP.endConnection();
    };
  }, []);

  const handlePurchase = async (sku: string) => {
    setLoading(true);
    try {
      await IAP.requestSubscription({ sku });
    } catch (error: any) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  };

  const isPro = user?.plan === 'pro';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1A1A1A" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Plans & Pricing</Text>
        <View style={{ width: 44 }} />
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Supercharge Your Learning</Text>
        <Text style={styles.subtitle}>Choose the plan that fits your academic goals</Text>
        
        {/* Free Plan */}
        <View style={[styles.card, !isPro && styles.cardActive]}>
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.planName}>Free Tier</Text>
              <Text style={styles.planDesc}>For casual learners</Text>
            </View>
            <Text style={styles.price}>$0<Text style={styles.period}>/mo</Text></Text>
          </View>
          
          <View style={styles.featureList}>
            <FeatureItem text="10 AI messages per day" />
            <FeatureItem text="Basic Smart Tutor persona" />
            <FeatureItem text="Standard response speed" />
          </View>

          {!isPro && (
            <View style={styles.currentBadge}>
              <Text style={styles.currentBadgeText}>CURRENT PLAN</Text>
            </View>
          )}
        </View>

        {/* Pro Plan */}
        <View style={[styles.card, styles.proCard, isPro && styles.cardActivePro]}>
          <View style={styles.popularBadge}>
            <Text style={styles.popularBadgeText}>RECOMMENDED</Text>
          </View>
          
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.planNamePro}>Pro Plan</Text>
              <Text style={styles.planDescPro}>For serious students</Text>
            </View>
            <Text style={styles.pricePro}>$25<Text style={styles.periodPro}>/mo</Text></Text>
          </View>
          
          <View style={styles.featureList}>
            <FeatureItem text="Unlimited AI messages" pro />
            <FeatureItem text="Advanced Subject Specialists" pro />
            <FeatureItem text="Priority High-Speed access" pro />
            <FeatureItem text="Full Conversation Memory" pro />
          </View>
          
          {isPro ? (
            <View style={styles.currentBadgePro}>
              <Text style={styles.currentBadgeTextPro}>YOU ARE PRO</Text>
            </View>
          ) : (
            <TouchableOpacity 
              style={[styles.subscribeButton, loading && styles.buttonDisabled]} 
              onPress={() => handlePurchase('ai_tutor_pro_monthly')}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.subscribeButtonText}>Upgrade to Pro</Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        <Text style={styles.footerNote}>
          Subscriptions will auto-renew. Secure payments via Google Play.
        </Text>
      </View>
    </ScrollView>
  );
};

const FeatureItem = ({ text, pro }: { text: string; pro?: boolean }) => (
  <View style={styles.featureItem}>
    <Ionicons 
      name="checkmark-circle" 
      size={20} 
      color={pro ? '#0066FF' : '#10B981'} 
    />
    <Text style={[styles.featureText, pro && styles.featureTextPro]}>{text}</Text>
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 60,
    paddingBottom: 20,
  },
  backButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1A1A1A',
  },
  content: {
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1A1A1A',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  card: {
    backgroundColor: '#F8F9FA',
    borderRadius: 24,
    padding: 24,
    marginBottom: 24,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cardActive: {
    borderColor: '#E9ECEF',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  proCard: {
    backgroundColor: '#F0F7FF',
    borderColor: '#0066FF',
  },
  cardActivePro: {
    backgroundColor: '#FFFFFF',
  },
  popularBadge: {
    position: 'absolute',
    top: -14,
    alignSelf: 'center',
    backgroundColor: '#0066FF',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  popularBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  planName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#1A1A1A',
  },
  planNamePro: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#0066FF',
  },
  planDesc: {
    fontSize: 14,
    color: '#666666',
    marginTop: 4,
  },
  planDescPro: {
    fontSize: 14,
    color: '#0066FF',
    marginTop: 4,
    opacity: 0.8,
  },
  price: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  pricePro: {
    fontSize: 32,
    fontWeight: '800',
    color: '#1A1A1A',
  },
  period: {
    fontSize: 16,
    fontWeight: '400',
    color: '#666666',
  },
  periodPro: {
    fontSize: 16,
    fontWeight: '400',
    color: '#666666',
  },
  featureList: {
    marginBottom: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureText: {
    fontSize: 16,
    color: '#4B5563',
    marginLeft: 12,
  },
  featureTextPro: {
    color: '#1F2937',
    fontWeight: '500',
  },
  subscribeButton: {
    backgroundColor: '#0066FF',
    paddingVertical: 18,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 16,
    shadowColor: '#0066FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  buttonDisabled: {
    backgroundColor: '#A0C4FF',
  },
  subscribeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  currentBadge: {
    backgroundColor: '#E5E7EB',
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  currentBadgePro: {
    backgroundColor: '#10B981',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 16,
  },
  currentBadgeText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: 'bold',
  },
  currentBadgeTextPro: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  footerNote: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    marginTop: 32,
  },
  paymentMethodCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  paymentMethodTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#1A1A1A',
    marginBottom: 8,
  },
  paymentMethodText: {
    fontSize: 12,
    color: '#4B5563',
    marginBottom: 4,
  },
  bankDetailBox: {
    backgroundColor: '#F3F4F6',
    padding: 12,
    borderRadius: 8,
    marginVertical: 8,
  },
  bankName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#0066FF',
  },
  accountNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1A1A1A',
    letterSpacing: 1,
    marginVertical: 4,
  },
  accountHolder: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
  },
});
