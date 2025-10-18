import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Linking
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';

const API_URL = Constants.expoConfig?.extra?.EXPO_PUBLIC_BACKEND_URL || process.env.EXPO_PUBLIC_BACKEND_URL;

export default function LoginScreen() {
  const { isAuthenticated, login, loading } = useAuth();
  const [processingAuth, setProcessingAuth] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/dashboard');
    }
  }, [isAuthenticated]);

  useEffect(() => {
    // Handle auth callback - Check URL hash for session_id
    const checkForSessionId = async () => {
      // For web, check window.location.hash
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        const hash = window.location.hash;
        const sessionIdMatch = hash.match(/#session_id=([^&]+)/);
        
        if (sessionIdMatch) {
          setProcessingAuth(true);
          try {
            await login(sessionIdMatch[1]);
            // Clear hash from URL
            window.history.replaceState(null, '', window.location.pathname);
            router.replace('/dashboard');
          } catch (error) {
            console.error('Auth error:', error);
            alert('Authentication failed. Please try again.');
          } finally {
            setProcessingAuth(false);
          }
        }
      }
    };

    checkForSessionId();

    // Handle deep link from Emergent auth (for mobile)
    const handleUrl = async (event: { url: string }) => {
      const url = event.url;
      const sessionIdMatch = url.match(/#session_id=([^&]+)/);
      
      if (sessionIdMatch) {
        setProcessingAuth(true);
        try {
          await login(sessionIdMatch[1]);
          router.replace('/dashboard');
        } catch (error) {
          console.error('Auth error:', error);
          alert('Authentication failed. Please try again.');
        } finally {
          setProcessingAuth(false);
        }
      }
    };

    if (Platform.OS !== 'web') {
      const subscription = Linking.addEventListener('url', handleUrl);
      
      // Check if app was opened with URL
      Linking.getInitialURL().then((url) => {
        if (url) {
          handleUrl({ url });
        }
      });

      return () => subscription.remove();
    }
  }, [login]);

  const handleLogin = async () => {
    const redirectUrl = `${API_URL}/dashboard`;
    const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
    
    if (Platform.OS === 'web') {
      window.location.href = authUrl;
    } else {
      await WebBrowser.openBrowserAsync(authUrl);
    }
  };

  if (loading || processingAuth) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#4285F4" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name="mail" size={80} color="#4285F4" />
        </View>
        
        <Text style={styles.title}>SMS Forwarder</Text>
        <Text style={styles.subtitle}>
          Automatically forward your SMS messages to email in the background
        </Text>

        <View style={styles.featuresContainer}>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#34A853" />
            <Text style={styles.featureText}>Real-time SMS forwarding</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#34A853" />
            <Text style={styles.featureText}>Background operation</Text>
          </View>
          <View style={styles.feature}>
            <Ionicons name="checkmark-circle" size={24} color="#34A853" />
            <Text style={styles.featureText}>Secure and private</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.loginButton}
          onPress={handleLogin}
          activeOpacity={0.8}
        >
          <Ionicons name="logo-google" size={24} color="white" />
          <Text style={styles.loginButtonText}>Sign in with Google</Text>
        </TouchableOpacity>

        <Text style={styles.disclaimer}>
          By signing in, you agree to allow this app to read SMS messages
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#202124',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#5f6368',
    textAlign: 'center',
    marginBottom: 40,
    lineHeight: 24,
  },
  featuresContainer: {
    width: '100%',
    marginBottom: 40,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  featureText: {
    fontSize: 16,
    color: '#202124',
    marginLeft: 12,
  },
  loginButton: {
    flexDirection: 'row',
    backgroundColor: '#4285F4',
    paddingVertical: 16,
    paddingHorizontal: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    minWidth: 280,
  },
  loginButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 12,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#5f6368',
  },
  disclaimer: {
    marginTop: 24,
    fontSize: 12,
    color: '#80868b',
    textAlign: 'center',
  },
});