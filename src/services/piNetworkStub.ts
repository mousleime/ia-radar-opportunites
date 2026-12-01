import { PiNetworkConfig } from '../types';

/**
 * Pré-intégration architecturale pour le Pi SDK (v2.0) et Pi Sign-In.
 * Aucune connexion réelle au réseau Pi n'est effectuée ici : l'intégration réelle
 * nécessite l'enregistrement de l'application sur le Pi Developer Portal, le chargement
 * du script officiel sdk.minepi.com/pi-sdk.js et l'exécution dans Pi Browser sur Testnet.
 *
 * Règle de sécurité absolue : ne jamais demander de phrase secrète (passphrase)
 * ni de clé privée à l'utilisateur.
 */

export interface PiSDKInitOptions {
  version: '2.0';
  sandbox: boolean; // true = Pi Testnet
}

export interface PiAuthPreparationResult {
  readyForRealIntegration: boolean;
  sandboxMode: boolean;
  scopesPlanned: string[];
  message: string;
}

export const INITIAL_PI_CONFIG: PiNetworkConfig = {
  environment: 'Testnet (Sandbox)',
  sdkVersion: '2.0 (Architecture préparée)',
  signInPrepared: true,
  walletAddressPreview: 'Non connecté — En attente du Pi Browser & App ID Testnet',
  connected: false,
  lastStatusNote:
    'Architecture prête pour Pi Sign-In (scope username) et paiements Testnet validés manuellement. Aucun SDK Pi actif dans cette version.',
};

export function getPiSDKOptions(): PiSDKInitOptions {
  return {
    version: '2.0',
    sandbox: true, // Priorité Testnet avant toute mise en production
  };
}

export function simulatePiArchitectureCheck(): PiAuthPreparationResult {
  const options = getPiSDKOptions();
  return {
    readyForRealIntegration: false,
    sandboxMode: options.sandbox,
    scopesPlanned: ['username'],
    message:
      'Vérification d’architecture effectuée : les emplacements Pi.init({ version: "2.0", sandbox: true }) et Pi.authenticate(["username"]) sont préparés pour votre futur déploiement Testnet. Aucune transaction ni connexion Pi n’est simulée.',
  };
}
