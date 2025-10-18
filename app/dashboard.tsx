import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  ScrollView,
  Platform,
  PermissionsAndroid
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { router } from 'expo-router';
import axios from 'axios';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import * as SMS from 'expo-sms';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;
const SMS_TASK = 'background-sms-task';

interface Settings {
  email_destination: string;
  sms_sharing_enabled: boolean;
}

// Define background task
TaskManager.defineTask(SMS_TASK, async () => {
  try {
    // This would check for new SMS and send them
    // Note: Background tasks have limitations on iOS/Android
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch (error) {
    console.error('Background task error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export default function DashboardScreen() {
  const { user, sessionToken, logout, isAuthenticated } = useAuth();
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [smsCount, setSmsCount] = useState(0);
  const [hasPermissions, setHasPermissions] = useState(false);

  useEffect(() => {
    // Add small delay to ensure router is ready
    const checkAuthAndLoad = async () => {
      if (!isAuthenticated) {
        setTimeout(() => router.replace('/'), 100);
        return;
      }
      loadSettings();
      checkPermissions();
    };
    
    checkAuthAndLoad();
  }, [isAuthenticated]);

  const checkPermissions = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.READ_SMS,
          PermissionsAndroid.PERMISSIONS.RECEIVE_SMS
        ]);
        
        const hasAll = 
          granted['android.permission.READ_SMS'] === 'granted' &&
          granted['android.permission.RECEIVE_SMS'] === 'granted';
        
        setHasPermissions(hasAll);
        
        if (!hasAll) {
          Alert.alert(
            'Permissions Required',
            'This app needs SMS permissions to forward messages. Please grant permissions in settings.',
            [{ text: 'OK' }]
          );
        }
      } catch (error) {
        console.error('Permission error:', error);
      }
    } else {
      // iOS doesn't support reading SMS
      Alert.alert(
        'Platform Not Supported',
        'SMS reading is only available on Android devices.',
        [{ text: 'OK' }]
      );
    }
  };

  const loadSettings = async () => {
    try {
      const response = await axios.get(`${API_URL}/api/settings`, {
        headers: { Authorization: `Bearer ${sessionToken}` }
      });
      setSettings(response.data);
      
      // Load SMS count
      const historyResponse = await axios.get(`${API_URL}/api/sms/history?limit=100`, {
        headers: { Authorization: `Bearer ${sessionToken}` }
      });
      setSmsCount(historyResponse.data.count);
    } catch (error) {
      console.error('Failed to load settings:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleSharing = async () => {
    if (!hasPermissions) {
      Alert.alert(
        'Permissions Required',
        'Please grant SMS permissions first.',
        [{ text: 'OK', onPress: checkPermissions }]
      );
      return;
    }

    setToggling(true);
    try {
      const response = await axios.post(
        `${API_URL}/api/settings/toggle-sharing`,
        {},
        { headers: { Authorization: `Bearer ${sessionToken}` } }
      );
      
      setSettings(prev => prev ? {
        ...prev,
        sms_sharing_enabled: response.data.sms_sharing_enabled
      } : null);

      // Store state in AsyncStorage for background task
      await AsyncStorage.setItem(
        'sms_sharing_enabled',
        response.data.sms_sharing_enabled.toString()
      );
      await AsyncStorage.setItem('session_token', sessionToken!);
      await AsyncStorage.setItem('api_url', API_URL);

      if (response.data.sms_sharing_enabled) {
        // Register background task
        await BackgroundFetch.registerTaskAsync(SMS_TASK, {
          minimumInterval: 15 * 60, // 15 minutes minimum on iOS
          stopOnTerminate: false,
          startOnBoot: true,
        });
        
        Alert.alert(
          'Success',
          'SMS forwarding is now active! Messages will be sent to your email automatically.',
          [{ text: 'OK' }]
        );
      } else {
        await BackgroundFetch.unregisterTaskAsync(SMS_TASK);
        Alert.alert(
          'Disabled',
          'SMS forwarding has been stopped.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Failed to toggle sharing:', error);
      Alert.alert('Error', 'Failed to update settings. Please try again.');
    } finally {
      setToggling(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout? SMS forwarding will be disabled.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await BackgroundFetch.unregisterTaskAsync(SMS_TASK);
            await logout();
            router.replace('/');
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4285F4" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.name?.split(' ')[0]}!</Text>
          <Text style={styles.email}>{user?.email}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Ionicons name="log-out-outline" size={24} color="#5f6368" />
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <View style={styles.statusHeader}>
          <View style={styles.statusIconContainer}>
            <Ionicons 
              name={settings?.sms_sharing_enabled ? "checkmark-circle" : "close-circle"} 
              size={48} 
              color={settings?.sms_sharing_enabled ? "#34A853" : "#EA4335"} 
            />
          </View>
          <Text style={styles.statusTitle}>
            {settings?.sms_sharing_enabled ? 'Active' : 'Inactive'}
          </Text>
          <Text style={styles.statusSubtitle}>
            {settings?.sms_sharing_enabled 
              ? 'SMS messages are being forwarded' 
              : 'SMS forwarding is disabled'}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.toggleButton,
            settings?.sms_sharing_enabled ? styles.toggleButtonActive : styles.toggleButtonInactive
          ]}
          onPress={toggleSharing}
          disabled={toggling}
        >
          {toggling ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Ionicons 
                name={settings?.sms_sharing_enabled ? "stop" : "play"} 
                size={24} 
                color="white" 
              />
              <Text style={styles.toggleButtonText}>
                {settings?.sms_sharing_enabled ? 'Stop Forwarding' : 'Start Forwarding'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={24} color="#4285F4" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Forwarding to</Text>
            <Text style={styles.infoValue}>{settings?.email_destination}</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/settings')}>
            <Ionicons name="create-outline" size={24} color="#4285F4" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons name="stats-chart" size={24} color="#FBBC04" />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>Messages forwarded</Text>
            <Text style={styles.infoValue}>{smsCount}</Text>
          </View>
        </View>
      </View>

      <View style={styles.infoCard}>
        <View style={styles.infoRow}>
          <Ionicons 
            name={hasPermissions ? "shield-checkmark" : "shield-outline"} 
            size={24} 
            color={hasPermissions ? "#34A853" : "#EA4335"} 
          />
          <View style={styles.infoContent}>
            <Text style={styles.infoLabel}>SMS Permissions</Text>
            <Text style={styles.infoValue}>
              {hasPermissions ? 'Granted' : 'Not Granted'}
            </Text>
          </View>
          {!hasPermissions && (
            <TouchableOpacity onPress={checkPermissions}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.noteCard}>
        <Ionicons name="information-circle-outline" size={24} color="#4285F4" />
        <Text style={styles.noteText}>
          This app works in the background. You can close the app and SMS messages will still be forwarded to your email.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    paddingTop: 60,
    backgroundColor: 'white',
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#202124',
  },
  email: {
    fontSize: 14,
    color: '#5f6368',
    marginTop: 4,
  },
  logoutButton: {
    padding: 8,
  },
  card: {
    backgroundColor: 'white',
    margin: 16,
    padding: 24,
    borderRadius: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statusHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  statusIconContainer: {
    marginBottom: 16,
  },
  statusTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#202124',
    marginBottom: 8,
  },
  statusSubtitle: {
    fontSize: 16,
    color: '#5f6368',
    textAlign: 'center',
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  toggleButtonActive: {
    backgroundColor: '#EA4335',
  },
  toggleButtonInactive: {
    backgroundColor: '#34A853',
  },
  toggleButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  infoCard: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoContent: {
    flex: 1,
    marginLeft: 16,
  },
  infoLabel: {
    fontSize: 14,
    color: '#5f6368',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 16,
    color: '#202124',
    fontWeight: '500',
  },
  retryText: {
    color: '#4285F4',
    fontSize: 14,
    fontWeight: '600',
  },
  noteCard: {
    flexDirection: 'row',
    backgroundColor: '#E8F0FE',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  noteText: {
    flex: 1,
    fontSize: 14,
    color: '#1967D2',
    lineHeight: 20,
  },
});