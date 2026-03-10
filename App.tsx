import React, { useState, useEffect } from 'react';
import {
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
} from 'react-native';

import { initSDK, startPayment, EpaycoT2pEventEmitter } from 'react-native-epayco-t2p';

const App = () => {
  const [jwt, setJwt] = useState<string>('');
  const [env, setEnv] = useState<'DEV' | 'CERT' | 'PROD'>('CERT');
  const [amount, setAmount] = useState<string>('50000');
  const [tax, setTax] = useState<string>('9500');
  const [tip, setTip] = useState<string>('0');
  const [installments, setInstallments] = useState<string>('1');
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [loadingMsg, setLoadingMsg] = useState<string>('');

  useEffect(() => {
    const subscription = EpaycoT2pEventEmitter.addListener('onT2PEvent', (event: string) => {
      console.log('T2P Event:', event);
      const eventLabels: Record<string, string> = {
        GETTING_KEYS: '🔑 Obteniendo claves...',
        PROCESSING: '⚙️ Procesando transacción...',
        NFC_WAITING: '📱 Acerca la tarjeta al celular...',
        NFC_READING: '💳 Leyendo tarjeta...',
        FINALIZING: '✅ Finalizando cobro...',
      };
      setLoadingMsg(eventLabels[event] || event);
    });
    return () => subscription.remove();
  }, []);

  const handleInitSDK = async () => {
    if (!jwt.trim()) {
      Alert.alert('Error', 'Ingresa un JWT válido.');
      return;
    }
    try {
      setLoadingMsg('Configurando T2P...');
      const result = await initSDK(jwt, env);
      if (result.success) {
        setIsInitialized(true);
        Alert.alert('✅ Éxito', result.message);
      }
    } catch (error: any) {
      Alert.alert('❌ Error Init', error?.message || 'Fallo desconocido');
    } finally {
      setLoadingMsg('');
    }
  };

  const handleCharge = async () => {
    if (!isInitialized) {
      Alert.alert('Atención', 'Debes inicializar el lector primero.');
      return;
    }

    try {
      const baseAmount = amount;
      const taxAmount = tax;
      const tipAmount = tip;
      const total = (parseInt(amount || '0', 10) + parseInt(tax || '0', 10) + parseInt(tip || '0', 10)).toString();

      const result = await startPayment({
        baseAmount,
        taxAmount,
        tipAmount,
        icoAmount: '0',
        totalAmount: total,
        installments: parseInt(installments || '1', 10),
        accountType: 'debit',
        percentageIva: '19',
        percentageIco: '0',
        percentageTip: '0',
      });

      if (result.success) {
        setLoadingMsg('');
        Alert.alert('🎉 Pago Exitoso', result.message);
      }
    } catch (error: any) {
      Alert.alert('❌ Cobro Fallido', error?.message || 'Rechazado');
    } finally {
      setLoadingMsg('');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Epayco T2P Demo</Text>
        <Text style={styles.subtitle}>Bridge Headless (Sin UI Nativa)</Text>

        {/* SECCIÓN 1: CONFIGURACIÓN */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>1. Configuración</Text>

          <Text style={styles.label}>JWT Autenticación</Text>
          <TextInput
            style={styles.input}
            value={jwt}
            onChangeText={setJwt}
            placeholder="Pega tu JWT aquí"
            multiline
            numberOfLines={3}
          />

          <Text style={styles.label}>Entorno</Text>
          <View style={styles.envRow}>
            {(['DEV', 'CERT', 'PROD'] as const).map((e) => (
              <TouchableOpacity
                key={e}
                style={[styles.envButton, env === e && styles.envButtonActive]}
                onPress={() => setEnv(e)}
              >
                <Text style={[styles.envText, env === e && styles.envTextActive]}>
                  {e}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.button, isInitialized && styles.buttonDisabled]}
            onPress={handleInitSDK}
            disabled={isInitialized}
          >
            <Text style={styles.buttonText}>
              {isInitialized ? '✅ Lector Configurado' : 'Inicializar Hardware T2P'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* SECCIÓN 2: COBRO */}
        <View style={[styles.card, !isInitialized && styles.cardDisabled]}>
          <Text style={styles.sectionTitle}>2. Cobro T2P</Text>

          <Text style={styles.label}>Valor Base ($)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={amount}
            onChangeText={setAmount}
          />

          <Text style={styles.label}>IVA ($)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={tax}
            onChangeText={setTax}
          />

          <Text style={styles.label}>Propina ($)</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={tip}
            onChangeText={setTip}
          />

          <Text style={styles.label}>Cuotas</Text>
          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={installments}
            onChangeText={setInstallments}
          />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>TOTAL A COBRAR:</Text>
            <Text style={styles.totalValue}>
              ${(parseInt(amount || '0', 10) + parseInt(tax || '0', 10) + parseInt(tip || '0', 10)).toLocaleString()}
            </Text>
          </View>

          <TouchableOpacity style={styles.buttonAction} onPress={handleCharge}>
            <Text style={styles.buttonText}>Realizar Cobro T2P</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* OVERLAY DE CARGA */}
      {!!loadingMsg && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#ffffff" />
          <Text style={styles.loadingText}>{loadingMsg}</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F6F8' },
  scrollContent: { padding: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#333', textAlign: 'center', marginTop: 20 },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 20 },
  card: {
    backgroundColor: 'white', borderRadius: 12, padding: 20,
    shadowColor: '#000', shadowOpacity: 0.1, shadowRadius: 10, elevation: 5, marginBottom: 20,
  },
  cardDisabled: { opacity: 0.5 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '600', color: '#555', marginBottom: 5, marginTop: 10 },
  input: {
    borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12,
    fontSize: 16, color: '#333', backgroundColor: '#fafafa',
  },
  envRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 5 },
  envButton: {
    flex: 1, padding: 10, borderRadius: 8, alignItems: 'center',
    borderWidth: 1, borderColor: '#ddd', backgroundColor: '#fafafa',
  },
  envButtonActive: { backgroundColor: '#4A90E2', borderColor: '#4A90E2' },
  envText: { fontWeight: '600', color: '#555' },
  envTextActive: { color: 'white' },
  button: { backgroundColor: '#4A90E2', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  buttonDisabled: { backgroundColor: '#A0C6A0' },
  buttonAction: { backgroundColor: '#E74C3C', padding: 15, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  totalRow: {
    flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 15,
    borderTopWidth: 1, borderColor: '#eee', marginTop: 15,
  },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 18, fontWeight: 'bold', color: '#E74C3C' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center', alignItems: 'center', zIndex: 1000,
  },
  loadingText: { color: 'white', marginTop: 15, fontSize: 16, fontWeight: '600' },
});

export default App;
