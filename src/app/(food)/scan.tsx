import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Icon, Label } from '@/components/ui';
import { Icons } from '@/constants/icons';
import { Spacing } from '@/constants/theme';
import { getFoodByBarcode } from '@/db/nutrition';
import { lookupBarcode } from '@/lib/open-food-facts';

export default function ScanScreen() {
  const { day, meal } = useLocalSearchParams<{ day: string; meal: string }>();
  const db = useSQLiteContext();
  const [permission, requestPermission] = useCameraPermissions();
  const [busy, setBusy] = useState(false);
  // The camera reports the same code many times per second; handle it once.
  const handled = useRef(false);

  async function onScanned({ data }: BarcodeScanningResult) {
    if (handled.current) return;
    handled.current = true;
    setBusy(true);
    try {
      const local = await getFoodByBarcode(db, data);
      if (local) {
        router.replace({ pathname: '/add-food', params: { day, meal, foodId: String(local.id) } });
        return;
      }
      const food = await lookupBarcode(data);
      if (food) {
        router.replace({ pathname: '/add-food', params: { day, meal, food: JSON.stringify(food) } });
        return;
      }
      Alert.alert(
        'Produkt nicht gefunden',
        `Barcode ${data} ist nicht in Open Food Facts. Möchtest du es manuell eintragen?`,
        [
          { text: 'Nochmal scannen', onPress: reset },
          {
            text: 'Manuell eintragen',
            onPress: () =>
              router.replace({
                pathname: '/add-food',
                params: { day, meal, manual: '1', barcode: data },
              }),
          },
        ]
      );
    } catch {
      Alert.alert('Keine Verbindung', 'Das Produkt konnte nicht abgerufen werden.', [
        { text: 'OK', onPress: reset },
      ]);
    }
  }

  function reset() {
    handled.current = false;
    setBusy(false);
  }

  if (!permission) return <View style={styles.fill} />;

  if (!permission.granted) {
    return (
      <SafeAreaView style={[styles.fill, styles.center, { padding: Spacing.four, gap: Spacing.three }]}>
        <Label style={{ color: 'white', textAlign: 'center' }}>
          Für den Barcode-Scanner braucht die App Zugriff auf die Kamera.
        </Label>
        <Button title="Kamera erlauben" onPress={requestPermission} />
        <Button title="Abbrechen" variant="plain" onPress={() => router.back()} />
      </SafeAreaView>
    );
  }

  return (
    <View style={styles.fill}>
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={busy ? undefined : onScanned}
      />
      {/* Transparent overlay: a background colour here would hide the camera image. */}
      <SafeAreaView style={styles.overlay}>
        <View style={{ alignItems: 'flex-end', padding: Spacing.three }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Schließen"
            onPress={() => router.back()}
            hitSlop={8}
            style={({ pressed }) => [styles.close, { opacity: pressed ? 0.7 : 1 }]}>
            <Icon icon={Icons.close} size={18} color="white" />
          </Pressable>
        </View>
        <View style={styles.center}>
          <View style={styles.frame} />
        </View>
        <View style={[styles.center, { padding: Spacing.four }]}>
          {busy ? (
            <ActivityIndicator color="white" size="large" />
          ) : (
            <Label style={{ color: 'white' }}>Barcode in den Rahmen halten</Label>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: 'black' },
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: 'space-between',
    pointerEvents: 'box-none',
  },
  center: { alignItems: 'center', justifyContent: 'center' },
  close: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: 280,
    height: 160,
    borderWidth: 3,
    borderColor: 'white',
    borderRadius: 16,
  },
});
