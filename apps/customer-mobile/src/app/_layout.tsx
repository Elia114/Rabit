import { Inter_400Regular, Inter_700Bold, useFonts } from '@expo-google-fonts/inter';
import { Tabs } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { useEffect } from 'react';
import { colors } from '@rabit/ui';
import { AuthProvider } from '@rabit/ui/auth';
import { EmptyState } from '@rabit/ui/native';
import { db } from '../db';
import { Screen } from '../screen';

SplashScreen.preventAutoHideAsync();

const tabs: { name: string; title: string; icon: SymbolViewProps['name'] }[] = [
  { name: 'index', title: 'Inicio', icon: { ios: 'house', android: 'home', web: 'home' } },
  { name: 'search', title: 'Buscar', icon: { ios: 'magnifyingglass', android: 'search', web: 'search' } },
  { name: 'orders', title: 'Pedidos', icon: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' } },
  { name: 'profile', title: 'Perfil', icon: { ios: 'person', android: 'person', web: 'person' } },
];

export default function Layout() {
  const [loaded, error] = useFonts({ Inter_400Regular, Inter_700Bold });
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);
  if (!ready) return null;

  if (!db) {
    return (
      <Screen title="rabit.">
        <EmptyState title="Falta conectar el servidor" message="Esta versión de prueba todavía no tiene un servidor de RABIT en internet." />
      </Screen>
    );
  }

  return (
    <AuthProvider db={db}>
      <StatusBar style="dark" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primaryText,
          tabBarInactiveTintColor: colors.muted,
        }}
      >
        {tabs.map(({ name, title, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarIcon: ({ color }) => <SymbolView name={icon} tintColor={color} size={24} />,
            }}
          />
        ))}
        <Tabs.Screen name="address" options={{ href: null }} />
      </Tabs>
    </AuthProvider>
  );
}
