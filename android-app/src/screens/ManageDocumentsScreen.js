import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, Alert, Linking } from 'react-native';
import api, { getFullFileUrl } from '../config/apiConfig';

export default function ManageDocumentsScreen({ route, navigation }) {
  const { student } = route.params;
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCertificates();
  }, []);

  const loadCertificates = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/certificates/student/${student.studentId}`);
      if (Array.isArray(res.data)) {
        setCertificates(res.data);
      } else if (res.data && Array.isArray(res.data.certificates)) {
        setCertificates(res.data.certificates);
      } else {
        setCertificates([]);
      }
    } catch (err) {
      Alert.alert('Error', 'Failed to load documents');
      setCertificates([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRevoke = (certId) => {
    Alert.alert(
      'Revoke Certificate',
      'Are you sure you want to permanently delete this certificate? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              await api.post(`/certificates/${certId}/revoke`);
              Alert.alert('Success', 'Certificate permanently deleted successfully.');
              loadCertificates();
            } catch (err) {
              Alert.alert('Error', 'Failed to revoke certificate');
            }
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Manage Documents</Text>
        <Text style={styles.studentName}>{student.name} ({student.studentId})</Text>
      </View>

      {loading ? <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 40 }} /> :
       certificates.length === 0 ? <Text style={styles.emptyText}>No documents found for this student.</Text> :
        <FlatList
          data={certificates}
          keyExtractor={(item) => item.certificateId?.toString() || item.certificateKey}
          contentContainerStyle={{ padding: 15 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.certificateName || "Document"}</Text>
              <Text style={styles.cardText}>Cert Key: {item.certificateKey || item.certificateId}</Text>
              
              <View style={styles.cardActions}>
                {item.pdfUrl && (
                  <TouchableOpacity 
                    style={[styles.actionBtn, { backgroundColor: '#2563eb' }]} 
                    onPress={() => Linking.openURL(getFullFileUrl(item.pdfUrl))}
                  >
                    <Text style={styles.actionBtnText}>View Document</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#e74c3c' }]} onPress={() => handleRevoke(item.certificateId)}>
                  <Text style={styles.actionBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      }
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7f6' },
  header: { backgroundColor: '#0f172a', padding: 20, paddingTop: 40 },
  headerTitle: { color: '#fff', fontSize: 20, fontWeight: 'bold' },
  studentName: { color: '#94a3b8', fontSize: 14, marginTop: 5 },
  emptyText: { textAlign: 'center', marginTop: 40, color: '#64748b', fontSize: 16 },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 15, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  cardText: { fontSize: 14, color: '#475569', marginTop: 5 },
  cardActions: { flexDirection: 'row', marginTop: 15, gap: 10 },
  actionBtn: { paddingVertical: 8, paddingHorizontal: 15, borderRadius: 6 },
  actionBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
});
