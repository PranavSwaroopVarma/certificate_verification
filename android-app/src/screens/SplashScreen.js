import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    const checkToken = async () => {
      try {
        const token = await AsyncStorage.getItem('userToken');
        const rolesString = await AsyncStorage.getItem('userRoles');
        
        if (token) {
          const roles = rolesString ? JSON.parse(rolesString) : [];
          if (roles.includes('ROLE_ADMIN') || roles.includes('ADMIN')) {
            navigation.replace('AdminDashboard');
          } else {
            navigation.replace('StudentDashboard');
          }
        } else {
          navigation.replace('Login');
        }
      } catch (e) {
        navigation.replace('Login');
      }
    };

    // Simulate loading time for splash screen
    setTimeout(checkToken, 2000);
  }, [navigation]);

  return (
    <View style={styles.container}>
      <Text style={styles.logoText}>CertiVerify</Text>
      <Text style={styles.subText}>Blockchain Document Verification</Text>
      <ActivityIndicator size="large" color="#ffffff" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoText: {
    fontSize: 40,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 10,
  },
  subText: {
    fontSize: 16,
    color: '#94a3b8',
  },
  loader: {
    marginTop: 30,
  },
});
