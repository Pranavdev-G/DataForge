import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View } from 'react-native';

// Screens
import SplashScreen from './src/screens/SplashScreen';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import ProjectsScreen from './src/screens/ProjectsScreen';
import FormsScreen from './src/screens/FormsScreen';
import DynamicFormScreen from './src/screens/DynamicFormScreen';
import SubmissionSuccessScreen from './src/screens/SubmissionSuccessScreen';
import PendingSyncScreen from './src/screens/PendingSyncScreen';
import SubmissionHistoryScreen from './src/screens/SubmissionHistoryScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabNavigator({ onLogout }) {
  return (
    <Tab.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: '#090d16', elevation: 0, shadowOpacity: 0 },
        headerTintColor: '#f8fafc',
        headerTitleStyle: { fontWeight: '800' },
        tabBarStyle: {
          backgroundColor: '#090d16',
          borderTopColor: '#1e293b',
          height: 60,
          paddingBottom: 8,
          paddingTop: 8,
        },
        tabBarActiveTintColor: '#38bdf8',
        tabBarInactiveTintColor: '#64748b',
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'Home',
          headerShown: false,
          tabBarLabel: 'Home',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>🏠</Text>,
        }}
      />
      <Tab.Screen
        name="ProjectsTab"
        component={ProjectsScreen}
        options={{
          title: 'Projects',
          headerShown: false,
          tabBarLabel: 'Projects',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>📁</Text>,
        }}
      />
      <Tab.Screen
        name="SyncTab"
        component={PendingSyncScreen}
        options={{
          title: 'Sync Queue',
          headerShown: false,
          tabBarLabel: 'Sync',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>⚡</Text>,
        }}
      />
      <Tab.Screen
        name="HistoryTab"
        component={SubmissionHistoryScreen}
        options={{
          title: 'History',
          headerShown: false,
          tabBarLabel: 'History',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>📋</Text>,
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          headerShown: false,
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>⚙️</Text>,
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        options={{
          title: 'Profile',
          headerShown: false,
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color }) => <Text style={{ color, fontSize: 16 }}>👤</Text>,
        }}
      >
        {(props) => <ProfileScreen {...props} onLogout={onLogout} />}
      </Tab.Screen>
    </Tab.Navigator>
  );
}

export default function App() {
  const [appState, setAppState] = useState('splash'); // splash, auth, app

  if (appState === 'splash') {
    return (
      <>
        <StatusBar style="light" />
        <SplashScreen onFinish={(isAuthenticated) => setAppState(isAuthenticated ? 'app' : 'auth')} />
      </>
    );
  }

  return (
    <NavigationContainer>
      <StatusBar style="light" />
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: '#090d16' },
          headerTintColor: '#f8fafc',
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: '#090d16' },
        }}
      >
        {appState === 'auth' ? (
          <Stack.Screen
            name="Login"
            options={{ headerShown: false }}
          >
            {(props) => <LoginScreen {...props} onLoginSuccess={() => setAppState('app')} />}
          </Stack.Screen>
        ) : (
          <>
            <Stack.Screen
              name="Main"
              options={{ headerShown: false }}
            >
              {(props) => <TabNavigator {...props} onLogout={() => setAppState('auth')} />}
            </Stack.Screen>
            <Stack.Screen
              name="Forms"
              component={FormsScreen}
              options={{ title: 'Project Forms' }}
            />
            <Stack.Screen
              name="DynamicForm"
              component={DynamicFormScreen}
              options={({ route }) => ({ title: route.params?.formTitle || 'Data Collection' })}
            />
            <Stack.Screen
              name="SubmissionSuccess"
              component={SubmissionSuccessScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="PendingSync"
              component={PendingSyncScreen}
              options={{ title: 'Offline Queue' }}
            />
            <Stack.Screen
              name="SubmissionHistory"
              component={SubmissionHistoryScreen}
              options={{ title: 'Submission History' }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
