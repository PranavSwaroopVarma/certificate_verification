import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import SplashScreen from '../screens/SplashScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import StudentDashboardScreen from '../screens/StudentDashboardScreen';
import VerifyScreen from '../screens/VerifyScreen';
import IssueScreen from '../screens/IssueScreen';
import CertificateDetailsScreen from '../screens/CertificateDetailsScreen';
import ManageStudentsScreen from '../screens/ManageStudentsScreen';
import ManageDocumentsScreen from '../screens/ManageDocumentsScreen';

const Stack = createNativeStackNavigator();

export default function AppNavigator() {
  return (
    <Stack.Navigator initialRouteName="Splash" screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
      <Stack.Screen name="StudentDashboard" component={StudentDashboardScreen} />
      <Stack.Screen name="ManageStudents" component={ManageStudentsScreen} options={{ headerShown: true, title: 'Manage Students' }} />
      <Stack.Screen name="ManageDocuments" component={ManageDocumentsScreen} options={{ headerShown: true, title: 'Manage Documents' }} />
      <Stack.Screen name="Verify" component={VerifyScreen} options={{ headerShown: true, title: 'Verify Document' }} />
      <Stack.Screen name="Issue" component={IssueScreen} options={{ headerShown: true, title: 'Issue Certificate' }} />
      <Stack.Screen name="CertificateDetails" component={CertificateDetailsScreen} options={{ headerShown: true, title: 'Certificate Details' }} />
    </Stack.Navigator>
  );
}
