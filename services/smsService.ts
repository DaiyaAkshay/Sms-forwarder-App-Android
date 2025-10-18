import * as SMS from 'expo-sms';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export class SMSService {
  private static listener: any = null;

  static async sendSMSToBackend(sender: string, content: string, timestamp: string) {
    try {
      const sessionToken = await AsyncStorage.getItem('session_token');
      const apiUrl = await AsyncStorage.getItem('api_url');

      if (!sessionToken || !apiUrl) {
        console.error('Missing session token or API URL');
        return false;
      }

      await axios.post(
        `${apiUrl}/api/sms/receive`,
        { sender, content, timestamp },
        { headers: { Authorization: `Bearer ${sessionToken}` } }
      );

      return true;
    } catch (error) {
      console.error('Failed to send SMS to backend:', error);
      return false;
    }
  }

  static async startMonitoring() {
    // Note: expo-sms doesn't provide a listener for incoming SMS
    // On Android, you would need to use a native module or react-native-sms-retriever
    // For now, this is a placeholder that demonstrates the structure
    console.log('SMS monitoring started');
    
    // In a real implementation, you would:
    // 1. Use Android's SmsReceiver to listen for incoming SMS
    // 2. Parse the SMS data
    // 3. Call sendSMSToBackend with the data
  }

  static stopMonitoring() {
    if (this.listener) {
      this.listener.remove();
      this.listener = null;
    }
    console.log('SMS monitoring stopped');
  }
}

export default SMSService;