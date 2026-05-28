import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#0A0A0F',
          borderTopColor: '#1A1A2E',
          height: 60,
        },
        tabBarInactiveTintColor: '#444',
      }}
    >
      <Tabs.Screen
        name="gravity"
        options={{
          title: 'Gravity',
          tabBarActiveTintColor: '#60EFFF',
          tabBarIcon: ({ color }) => <Ionicons name="planet-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="rotation"
        options={{
          title: 'Rotation',
          tabBarActiveTintColor: '#FF6BF8',
          tabBarIcon: ({ color }) => <Ionicons name="card-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="gyroscope"
        options={{
          title: 'Gyro',
          tabBarActiveTintColor: '#FF4D6D',
          tabBarIcon: ({ color }) => <Ionicons name="flash-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="accelerometer"
        options={{
          title: 'Accel',
          tabBarActiveTintColor: '#FF6B35',
          tabBarIcon: ({ color }) => <Ionicons name="radio-outline" size={24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="magnetic"
        options={{
          title: 'Magnetic',
          tabBarActiveTintColor: '#4CC9F0',
          tabBarIcon: ({ color }) => <Ionicons name="compass-outline" size={24} color={color} />,
        }}
      />
    </Tabs>
  );
}
