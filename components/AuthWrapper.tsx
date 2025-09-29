import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

interface AuthWrapperProps {
  children: React.ReactNode;
}

export default function AuthWrapper({ children }: AuthWrapperProps) {
  const { user, loading } = useAuth();

  useEffect(() => {
    console.log('AuthWrapper - user:', user ? 'exists' : 'null', 'loading:', loading);
    if (!loading && !user) {
      console.log('AuthWrapper - redirecting to login');
      router.replace('/login');
    }
  }, [user, loading]);

  if (loading) {
    console.log('AuthWrapper - showing loading');
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  if (!user) {
    console.log('AuthWrapper - no user, returning null');
    return null;
  }

  console.log('AuthWrapper - rendering children');
  return <>{children}</>;
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1E3A8A',
  },
});

