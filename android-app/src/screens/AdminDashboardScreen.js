import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function AdminDashboardScreen({ navigation }) {
  const [username, setUsername] = useState('');

  useEffect(() => {
    const fetchUserData = async () => {
      const storedUsername = await AsyncStorage.getItem('username');
      if (storedUsername) setUsername(storedUsername);
    };
    fetchUserData();
  }, []);

  const handleLogout = async () => {
    await AsyncStorage.clear();
    navigation.replace('Login');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin Dashboard</Text>
        <Text style={styles.welcomeText}>Welcome, {username}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Quick Actions</Text>
          
          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={() => navigation.navigate('ManageStudents')}
          >
            <Text style={styles.actionBtnText}>👥 Manage Students</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={() => navigation.navigate('Issue')}
          >
            <Text style={styles.actionBtnText}>📄 Issue Certificate (OCR)</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionBtn} 
            onPress={() => navigation.navigate('Verify', { isAdmin: true })}
          >
            <Text style={styles.actionBtnText}>🔍 Verify Document</Text>
          </TouchableOpacity>

        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f1f5f9' },
  header: { 
    paddingTop: 60, 
    paddingBottom: 20, 
    backgroundColor: '#0f172a', 
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold' },
  welcomeText: { color: '#94a3b8', fontSize: 14, marginTop: 5 },
  scrollContent: { padding: 20 },
  card: { 
    backgroundColor: '#fff', 
    borderRadius: 16, 
    padding: 20, 
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 2 }, 
    shadowOpacity: 0.05, 
    shadowRadius: 8, 
    elevation: 3,
    marginBottom: 20,
  },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#0f172a', marginBottom: 15 },
  actionBtn: { 
    backgroundColor: '#eff6ff', 
    borderWidth: 1, 
    borderColor: '#bfdbfe',
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 12,
  },
  actionBtnText: { color: '#1d4ed8', fontWeight: 'bold', fontSize: 16 },
  logoutBtn: { 
    backgroundColor: '#fee2e2', 
    padding: 15, 
    borderRadius: 12, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
  },
  logoutBtnText: { color: '#b91c1c', fontWeight: 'bold', fontSize: 16 },
});
