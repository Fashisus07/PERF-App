import { MaterialIcons } from '@expo/vector-icons';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { candadoRequerido } from '../../data/local/CandadoApp';
import { supabase } from '../../data/remote/supabaseClient';
import { authRepository } from '../../di/container';
import { AjustesScreen } from '../screens/ajustes/AjustesScreen';
import { AprobacionVoluntariosScreen } from '../screens/ajustes/AprobacionVoluntariosScreen';
import { ColaSincronizacionScreen } from '../screens/ajustes/ColaSincronizacionScreen';
import { PerfilDetalleScreen } from '../screens/ajustes/PerfilDetalleScreen';
import { PerfilesScreen } from '../screens/ajustes/PerfilesScreen';
import { PerfilVoluntarioScreen } from '../screens/ajustes/PerfilVoluntarioScreen';
import { ProcesarSolicitudScreen } from '../screens/ajustes/ProcesarSolicitudScreen';
import { ArchivoScreen } from '../screens/archivo/ArchivoScreen';
import { CambiarClaveScreen } from '../screens/auth/CambiarClaveScreen';
import { LoginScreen } from '../screens/auth/LoginScreen';
import { PantallaCandado } from '../screens/auth/PantallaCandado';
import { RecuperarClaveScreen } from '../screens/auth/RecuperarClaveScreen';
import { RegistroScreen } from '../screens/auth/RegistroScreen';
import { DetalleCasoScreen } from '../screens/detalle/DetalleCasoScreen';
import { EditarCasoScreen } from '../screens/detalle/EditarCasoScreen';
import { EditarSanidadScreen } from '../screens/detalle/EditarSanidadScreen';
import { NuevaNotaHistorialScreen } from '../screens/detalle/NuevaNotaHistorialScreen';
import { CambioEstadoScreen } from '../screens/estado/CambioEstadoScreen';
import { ConfirmacionCambioScreen } from '../screens/estado/ConfirmacionCambioScreen';
import { ErrorGuardadoScreen } from '../screens/rescate/ErrorGuardadoScreen';
import { NuevoRescateScreen } from '../screens/rescate/NuevoRescateScreen';
import { RescateGuardadoScreen } from '../screens/rescate/RescateGuardadoScreen';
import { CamadasScreen } from '../screens/camadas/CamadasScreen';
import { DetalleCamadaScreen } from '../screens/camadas/DetalleCamadaScreen';
import { CasosScreen } from '../screens/casos/CasosScreen';
import { AgendarTurnoScreen } from '../screens/turnos/AgendarTurnoScreen';
import { DirectorioClinicasScreen } from '../screens/turnos/DirectorioClinicasScreen';
import { EditarClinicaScreen } from '../screens/turnos/EditarClinicaScreen';
import { TurnoAgendadoScreen } from '../screens/turnos/TurnoAgendadoScreen';
import { TurnoNoDisponibleScreen } from '../screens/turnos/TurnoNoDisponibleScreen';
import { TurnosScreen } from '../screens/turnos/TurnosScreen';
import { colors, fonts } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const ICONOS: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  Casos: 'pets',
  Camadas: 'group',
  Turnos: 'event',
  Archivo: 'folder-special',
};

function TabBar({ state, navigation }: BottomTabBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: bottom }]}>
      <View style={styles.row}>
      {state.routes.map((route, i) => {
        const activo = state.index === i;
        const color = activo ? colors.primary : colors.textMuted;
        return (
          <Pressable key={route.key} style={styles.item} onPress={() => navigation.navigate(route.name)}>
            <View style={[styles.pill, activo && styles.pillActive]}>
              <MaterialIcons name={ICONOS[route.name]} size={28} color={color} />
            </View>
            <Text style={[styles.label, { color }]}>{route.name}</Text>
          </Pressable>
        );
      })}
      </View>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator tabBar={(p) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Casos" component={CasosScreen} />
      <Tab.Screen name="Camadas" component={CamadasScreen} />
      <Tab.Screen name="Turnos" component={TurnosScreen} />
      <Tab.Screen name="Archivo" component={ArchivoScreen} />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  // Con la sesión guardada se entra directo (también sin conexión); si no hay, se pide el login.
  const [rutaInicial, setRutaInicial] = useState<'Login' | 'Main' | 'CambiarClave' | 'ProcesarSolicitud' | null>(null);
  const [bloqueado, setBloqueado] = useState(false);
  const navigationRef = useRef<any>(null);

  useEffect(() => {
    // 1. Detectar si la URL proviene de una acción de aprobación/rechazo de coordinador o recuperación de Supabase
    if (typeof window !== 'undefined' && window.location) {
      const hash = window.location.hash || '';
      const search = window.location.search || '';
      if (search.includes('accion=aprobar_voluntario') || search.includes('accion=rechazar_voluntario')) {
        setRutaInicial('ProcesarSolicitud');
        return;
      }
      if (hash.includes('type=recovery') || search.includes('type=recovery')) {
        setRutaInicial('CambiarClave');
        return;
      }
    }

    // 2. Verificar voluntario autenticado
    (async () => {
      const voluntario = await authRepository.obtenerVoluntarioActual();
      if (!voluntario) return setRutaInicial('Login');
      setBloqueado(await candadoRequerido()); // huella o PIN del celular antes de mostrar los casos
      setRutaInicial('Main');
    })().catch(() => setRutaInicial('Login'));

    // 3. Suscripción a eventos de Supabase Auth (ej. link de recuperación procesado)
    // En Supabase v2, `SIGNED_IN` también puede dispararse al refrescar token o volver a enfocar la pestaña.
    // Solo redirigimos a `Main` si la pantalla actual es de autenticación; nunca reseteamos formularios en curso.
    const rutasAuth = new Set(['Login', 'Registro', 'RecuperarClave']);
    const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
      const rutaActual = navigationRef.current?.getCurrentRoute?.()?.name;
      if (event === 'PASSWORD_RECOVERY') {
        setRutaInicial('CambiarClave');
        if (rutaActual !== 'CambiarClave') {
          navigationRef.current?.navigate?.('CambiarClave');
        }
      } else if (event === 'SIGNED_IN' && session) {
        if (rutaActual && !rutasAuth.has(rutaActual)) return;
        const voluntario = await authRepository.obtenerVoluntarioActual();
        if (voluntario) {
          setRutaInicial('Main');
          navigationRef.current?.reset?.({ index: 0, routes: [{ name: 'Main' }] });
        }
      }
    });

    return () => {
      authListener?.subscription?.unsubscribe();
    };
  }, []);

  if (!rutaInicial) return null;
  if (bloqueado) {
    return (
      <PantallaCandado
        onDesbloqueado={() => setBloqueado(false)}
        onOtraCuenta={async () => {
          await authRepository.cerrarSesion();
          setRutaInicial('Login');
          setBloqueado(false);
        }}
      />
    );
  }

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator initialRouteName={rutaInicial} screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Login">
          {({ navigation }) => (
            <LoginScreen
              onLogin={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
              onRegistro={() => navigation.navigate('Registro')}
              onRecuperarClave={() => navigation.navigate('RecuperarClave')}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="Registro">
          {({ navigation }) => (
            <RegistroScreen
              onRegistrar={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] })}
              onLogin={() => navigation.goBack()}
            />
          )}
        </Stack.Screen>
        <Stack.Screen name="RecuperarClave" component={RecuperarClaveScreen} />
        <Stack.Screen name="CambiarClave" component={CambiarClaveScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="Ajustes" component={AjustesScreen} />
        <Stack.Screen name="AprobacionVoluntarios" component={AprobacionVoluntariosScreen} />
        <Stack.Screen name="ProcesarSolicitud" component={ProcesarSolicitudScreen} />
        <Stack.Screen name="PerfilVoluntario" component={PerfilVoluntarioScreen} />
        <Stack.Screen name="Perfiles" component={PerfilesScreen} />
        <Stack.Screen name="PerfilDetalle" component={PerfilDetalleScreen} />
        <Stack.Screen name="ColaSincronizacion" component={ColaSincronizacionScreen} />
        <Stack.Screen name="DetalleCaso" component={DetalleCasoScreen} />
        <Stack.Screen name="DetalleCamada" component={DetalleCamadaScreen} />
        <Stack.Screen name="EditarCaso" component={EditarCasoScreen} />
        <Stack.Screen name="EditarSanidad" component={EditarSanidadScreen} />
        <Stack.Screen name="NuevaNotaHistorial" component={NuevaNotaHistorialScreen} />
        <Stack.Screen name="NuevoRescate" component={NuevoRescateScreen} />
        <Stack.Screen name="RescateGuardado" component={RescateGuardadoScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="ErrorGuardado" component={ErrorGuardadoScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="DirectorioClinicas" component={DirectorioClinicasScreen} />
        <Stack.Screen name="EditarClinica" component={EditarClinicaScreen} />
        <Stack.Screen name="AgendarTurno" component={AgendarTurnoScreen} />
        <Stack.Screen name="TurnoAgendado" component={TurnoAgendadoScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="TurnoNoDisponible" component={TurnoNoDisponibleScreen} options={{ gestureEnabled: false }} />
        <Stack.Screen name="CambioEstado" component={CambioEstadoScreen} />
        <Stack.Screen name="ConfirmacionCambio" component={ConfirmacionCambioScreen} options={{ gestureEnabled: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border },
  row: { height: 92, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 },
  pill: { width: 68, height: 38, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.primarySoft },
  label: { fontFamily: fonts.semibold, fontSize: 13 },
});
