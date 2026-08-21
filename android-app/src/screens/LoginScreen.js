import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { API_BASE_URL } from '../config/apiConfig';

export default function LoginScreen({ navigation }) {
  const [input, setInput] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const trimmedInput = input.trim();
    if (!trimmedInput || !password) {
      Alert.alert('Error', 'Please enter your username/email and password');
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/login', { input: trimmedInput, password });
      const { token, roles, studentId, studentName, username, email } = response.data;

      // Store auth data
      await AsyncStorage.setItem('userToken', token);
      await AsyncStorage.setItem('userRoles', JSON.stringify(roles || []));
      await AsyncStorage.setItem('username', username || '');
      await AsyncStorage.setItem('email', email || '');
      
      if (studentId) {
        await AsyncStorage.setItem('studentId', studentId);
      }
      if (studentName) {
        await AsyncStorage.setItem('studentName', studentName);
      }

      // Navigate based on role
      if (roles && (roles.includes('ROLE_ADMIN') || roles.includes('ADMIN'))) {
        navigation.replace('AdminDashboard');
      } else {
        navigation.replace('StudentDashboard');
      }
    } catch (error) {
      console.log(error);
      if (!error.response) {
        Alert.alert('Network Error', `Unable to connect to server at ${API_BASE_URL}. Ensure PC and phone are on the same network.`);
      } else if (error.response.status === 401 || error.response.status === 403) {
        Alert.alert('Login Failed', error.response.data?.error || 'Invalid username or password.');
      } else if (error.response.status === 500) {
        Alert.alert('Server Error', 'The backend encountered an error.');
      } else {
        Alert.alert('Error', error.response.data?.error || 'An unexpected error occurred.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.formContainer}>
        <View style={styles.secureBadge}>
          <Text style={styles.secureBadgeText}>SECURE ACCESS</Text>
        </View>
        <Text style={styles.title}>Welcome Back</Text>
        <Text style={styles.subtitle}>Sign in to manage your credentials.</Text>

        <Text style={styles.inputLabel}>Institutional Email</Text>
        <TextInput
          style={styles.input}
          placeholder="Email or Username"
          value={input}
          onChangeText={setInput}
          autoCapitalize="none"
          keyboardType="email-address"
        />

        <Text style={styles.inputLabel}>Security Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        <TouchableOpacity 
          style={styles.button} 
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Sign In to Vault</Text>
          )}
        </TouchableOpacity>

        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>New to CertiVerify? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerLink}>Create Identity</Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity style={styles.publicVerifyButton} onPress={() => navigation.navigate('Verify', { isAdmin: false })}>
          <Text style={styles.publicVerifyText}>Public Certificate Verification</Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    justifyContent: 'center',
  },
  formContainer: {
    marginHorizontal: 20,
    backgroundColor: '#ffffff',
    padding: 25,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  secureBadge: {
    backgroundColor: '#eef2ff',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 100,
    alignSelf: 'flex-start',
    marginBottom: 20,
  },
  secureBadgeText: {
    color: '#4f46e5',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0f172a',
    marginBottom: 8,
    letterSpacing: -1,
  },
  subtitle: {
    fontSize: 15,
    color: '#64748b',
    marginBottom: 24,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 8,
    paddingLeft: 4,
  },
  input: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
    color: '#1e293b',
  },
  button: {
    backgroundColor: '#4f46e5',
    padding: 17,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
    shadowColor: '#4f46e5',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 15,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 16,
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  registerText: {
    color: '#64748b',
    fontSize: 14,
  },
  registerLink: {
    color: '#4f46e5',
    fontWeight: 'bold',
    fontSize: 14,
  },
  publicVerifyButton: {
    marginTop: 20,
    alignItems: 'center',
  },
  publicVerifyText: {
    color: '#2563eb',
    fontSize: 14,
    fontWeight: '600',
  }
});
