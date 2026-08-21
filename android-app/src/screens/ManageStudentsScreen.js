import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, FlatList, ActivityIndicator, Alert, ScrollView } from 'react-native';
import api from '../config/apiConfig';

export default function ManageStudentsScreen({ navigation }) {
  const [activeTab, setActiveTab] = useState('list'); // 'list' or 'add'
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    studentId: '', name: '', email: '', courseName: 'CSE',
    degreeType: 'B.Tech', academicYear: '', dateOfBirth: ''
  });
  const [isEditing, setIsEditing] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (activeTab === 'list') {
      loadStudents();
    }
  }, [activeTab]);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/students');
      setStudents(res.data);
    } catch (err) {
      Alert.alert('Error', 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStudent = async () => {
    if (!form.studentId || !form.name || !form.email) {
      Alert.alert('Error', 'Please fill required fields (ID, Name, Email)');
      return;
    }
    setLoading(true);
    try {
      if (isEditing) {
        await api.put(`/admin/students/${editingId}`, form);
        Alert.alert('Success', 'Student updated successfully');
      } else {
        await api.post('/admin/students', form);
        Alert.alert('Success', 'Student registered successfully');
      }
      setForm({ studentId: '', name: '', email: '', courseName: 'CSE', degreeType: 'B.Tech', academicYear: '', dateOfBirth: '' });
      setIsEditing(false);
      setActiveTab('list');
    } catch (err) {
      Alert.alert('Error', 'Failed to save student record');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (s) => {
    setForm(s);
    setEditingId(s.id || s._id);
    setIsEditing(true);
    setActiveTab('add');
  };

  return (
    <View style={styles.container}>
      <View style={styles.tabContainer}>
        <TouchableOpacity style={[styles.tab, activeTab === 'list' && styles.activeTab]} onPress={() => { setActiveTab('list'); setIsEditing(false); }}>
          <Text style={[styles.tabText, activeTab === 'list' && styles.activeTabText]}>Student Records</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.tab, activeTab === 'add' && styles.activeTab]} onPress={() => { setActiveTab('add'); if (!isEditing) setForm({ studentId: '', name: '', email: '', courseName: 'CSE', degreeType: 'B.Tech', academicYear: '', dateOfBirth: '' }); }}>
          <Text style={[styles.tabText, activeTab === 'add' && styles.activeTabText]}>{isEditing ? 'Edit Student' : 'Add Student'}</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'list' ? (
        loading ? <ActivityIndicator size="large" color="#4f46e5" style={{ marginTop: 20 }} /> :
        <FlatList
          data={students}
          keyExtractor={(item) => item.studentId}
          contentContainerStyle={{ padding: 15 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{item.name}</Text>
              <Text style={styles.cardText}>ID: {item.studentId}</Text>
              <Text style={styles.cardText}>Course: {item.courseName} ({item.degreeType})</Text>
              
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleEdit(item)}>
                  <Text style={styles.actionBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#3498db' }]} onPress={() => navigation.navigate('ManageDocuments', { student: item })}>
                  <Text style={styles.actionBtnText}>Documents</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      ) : (
        <ScrollView contentContainerStyle={{ padding: 20 }}>
          <Text style={styles.label}>Student ID</Text>
          <TextInput style={styles.input} value={form.studentId} onChangeText={t => setForm({...form, studentId: t})} placeholder="STU-001" />

          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} value={form.name} onChangeText={t => setForm({...form, name: t})} placeholder="John Doe" />

          <Text style={styles.label}>Email Address</Text>
          <TextInput style={styles.input} value={form.email} onChangeText={t => setForm({...form, email: t})} placeholder="john@uni.edu" keyboardType="email-address" autoCapitalize="none" />

          <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
          <TextInput style={styles.input} value={form.dateOfBirth} onChangeText={t => setForm({...form, dateOfBirth: t})} placeholder="2000-01-01" />

          <Text style={styles.label}>Degree Type</Text>
          <TextInput style={styles.input} value={form.degreeType} onChangeText={t => setForm({...form, degreeType: t})} placeholder="B.Tech, M.Tech..." />

          <Text style={styles.label}>Course Department</Text>
          <TextInput style={styles.input} value={form.courseName} onChangeText={t => setForm({...form, courseName: t})} placeholder="CSE, ECE..." />

          <Text style={styles.label}>Academic Year</Text>
          <TextInput style={styles.input} value={form.academicYear} onChangeText={t => setForm({...form, academicYear: t})} placeholder="2021-2025" />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveStudent} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveBtnText}>{isEditing ? 'Save Changes' : 'Register Student'}</Text>}
          </TouchableOpacity>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f7f6' },
  tabContainer: { flexDirection: 'row', backgroundColor: '#fff', elevation: 2 },
  tab: { flex: 1, padding: 15, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#4f46e5' },
  tabText: { color: '#64748b', fontWeight: 'bold' },
  activeTabText: { color: '#4f46e5' },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 10, marginBottom: 15, elevation: 2 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: '#1e293b' },
  cardText: { fontSize: 14, color: '#475569', marginTop: 5 },
  cardActions: { flexDirection: 'row', marginTop: 15, gap: 10 },
  actionBtn: { backgroundColor: '#f39c12', paddingVertical: 8, paddingHorizontal: 15, borderRadius: 6 },
  actionBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  label: { fontSize: 14, fontWeight: '600', color: '#334155', marginBottom: 5 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 12, marginBottom: 15 },
  saveBtn: { backgroundColor: '#4f46e5', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 10, marginBottom: 40 },
  saveBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 }
});
