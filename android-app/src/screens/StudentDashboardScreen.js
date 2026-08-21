import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  FlatList, 
  ActivityIndicator, 
  Share 
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { API_BASE_URL } from '../config/apiConfig';

export default function StudentDashboardScreen({ navigation }) {
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const storedName = await AsyncStorage.getItem('studentName');
        const storedId = await AsyncStorage.getItem('studentId');
        
        if (storedName) setStudentName(storedName);
        if (storedId) {
          setStudentId(storedId);
          await loadCertificates(storedId);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const loadCertificates = async (id) => {
    try {
      const response = await api.get(`/certificates/student/${id}`);
      if (Array.isArray(response.data)) {
        setCertificates(response.data);
      } else if (response.data.certificates) {
        setCertificates(response.data.certificates);
      }
    } catch (e) {
      console.log('Error fetching certificates:', e);
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.clear();
    navigation.replace('Login');
  };

  // Image 1: Share Portal Action
  const handleSharePortal = async (item) => {
    try {
      const sId = item.studentId || studentId || 'student';
      const cId = item.certificateId || item.certificateKey || item.id;
      const serverHost = API_BASE_URL.replace('/api', '');
      const shareUrl = `${serverHost}/verify/${sId}/${cId}`;
      await Share.share({
        title: 'Verified Credential Vault Record',
        message: `Verify authentic blockchain credential record for ${item.studentName || studentName || sId}: ${shareUrl}`,
        url: shareUrl,
      });
    } catch (error) {
      console.log('Error sharing:', error);
    }
  };

  const renderItem = ({ item }) => (
    <View style={styles.certCard}>
      <View style={styles.certHeader}>
        <Text style={styles.certTitle}>{item.certificateName || 'INTERNSHIP CERTIFICATE'}</Text>
        <Text
          style={[
            styles.statusBadge,
            item.status === 'REVOKED' ? styles.statusRevoked : styles.statusRegistered,
          ]}
        >
          {item.status || 'REGISTERED'}
        </Text>
      </View>

      <Text style={styles.certKey}>ID: {item.certificateKey || item.certificateId}</Text>
      <Text style={styles.certDate}>
        Issued: {item.issuedAt ? new Date(item.issuedAt).toLocaleDateString() : '20/08/2026'}
      </Text>

      {/* Image 1: Bottom Action Row */}
      <View style={styles.cardActionRow}>
        <TouchableOpacity
          style={styles.verifyRecordBtn}
          onPress={() => navigation.navigate('CertificateDetails', { certificate: item })}
        >
          <Text style={styles.verifyRecordBtnText}>Verify Record</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.sharePortalBtn}
          onPress={() => handleSharePortal(item)}
        >
          <Text style={styles.sharePortalBtnText}>Share Portal</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Student Dashboard</Text>
        <Text style={styles.welcomeText}>Welcome, {studentName || 'swaroop'}</Text>
        <Text style={styles.idText}>ID: {studentId}</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.actionsRow}>
          <Text style={styles.sectionTitle}>My Certificates</Text>
          <TouchableOpacity onPress={() => navigation.navigate('Verify', { isAdmin: false })}>
            <Text style={styles.verifyLink}>Verify Document</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#2563eb" style={{ marginTop: 30 }} />
        ) : (
          <FlatList
            data={certificates}
            keyExtractor={(item, index) => item.certificateKey || index.toString()}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No certificates found.</Text>
            }
          />
        )}

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutBtnText}>Logout</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc' },
  header: { 
    paddingTop: 55, 
    paddingBottom: 22, 
    backgroundColor: '#0f172a', 
    alignItems: 'center',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTitle: { color: '#fff', fontSize: 22, fontWeight: '900' },
  welcomeText: { color: '#e2e8f0', fontSize: 16, marginTop: 4, fontWeight: '600' },
  idText: { color: '#94a3b8', fontSize: 12, marginTop: 2 },
  content: { flex: 1, padding: 18 },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#0f172a' },
  verifyLink: { color: '#2563eb', fontWeight: 'bold', fontSize: 14 },
  listContainer: { paddingBottom: 20 },
  
  // Card
  certCard: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 20,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  certHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 6 },
  certTitle: { fontSize: 16, fontWeight: '800', color: '#0f172a', flex: 1, letterSpacing: -0.2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, fontSize: 10, fontWeight: '800', overflow: 'hidden' },
  statusRegistered: { backgroundColor: '#dcfce7', color: '#15803d' },
  statusRevoked: { backgroundColor: '#fee2e2', color: '#991b1b' },
  certKey: { color: '#64748b', fontSize: 14, marginBottom: 4, fontWeight: '500' },
  certDate: { color: '#94a3b8', fontSize: 12, marginBottom: 14 },

  // Image 1: Bottom Action Row
  cardActionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  verifyRecordBtn: { flex: 1, backgroundColor: '#fff', borderWidth: 1.5, borderColor: '#cbd5e1', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  verifyRecordBtnText: { color: '#0f172a', fontWeight: 'bold', fontSize: 13 },
  sharePortalBtn: { flex: 1, backgroundColor: '#059669', paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  sharePortalBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },

  emptyText: { textAlign: 'center', color: '#64748b', marginTop: 30, fontSize: 15 },
  logoutBtn: { 
    backgroundColor: '#fee2e2', 
    padding: 14, 
    borderRadius: 14, 
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#fecaca',
    marginTop: 10,
  },
  logoutBtnText: { color: '#b91c1c', fontWeight: 'bold', fontSize: 15 },
});
