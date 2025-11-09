# 📱 Guide de Déploiement - Application Investments

## 🔧 Corrections Effectuées

### Problème de Crash Résolu
Le crash lors du clic sur les onglets Investments et Charts était causé par:
- **Dépendances circulaires** dans les hooks React (useEffect, useCallback)
- **Re-renders infinis** causés par des dépendances incorrectes

### Solutions Appliquées
1. ✅ Suppression des dépendances circulaires dans `useEffect`
2. ✅ Utilisation de `setSelectedYear(prev => ...)` pour éviter les re-renders
3. ✅ Simplification de la logique de filtrage dans Investments
4. ✅ Refactorisation de `fetchMonthlyData` pour éliminer `selectedYear` des dépendances

---

## 📱 Tester sur Samsung S24 Ultra

### Prérequis
1. **Même réseau WiFi** pour téléphone et ordinateur
2. **Expo Go** installé sur le téléphone
   - [Android - Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

### Étapes
1. Sur votre ordinateur, dans le dossier du projet:
   ```bash
   npm run dev
   ```

2. Un QR code apparaîtra dans le terminal

3. Sur votre S24 Ultra:
   - Ouvrez **Expo Go**
   - Appuyez sur **"Scan QR code"**
   - Scannez le code affiché

4. L'application devrait se charger et fonctionner sans crash

---

## 🐛 Si le Crash Persiste

### Vérifier les Logs
1. Dans **Expo Go**, secouez le téléphone pour ouvrir le menu
2. Appuyez sur **"Show Dev Menu"**
3. Appuyez sur **"Debug Remote JS"**
4. Les erreurs s'afficheront dans la console du navigateur

### Nettoyer le Cache
```bash
# Sur votre ordinateur
npm start -- --clear

# Ou
npx expo start -c
```

### Réinstaller les Dépendances
```bash
rm -rf node_modules
npm install
npm run dev
```

---

## 📦 Créer une Application (Build Production)

### Option 1: Build Web (Simple)
```bash
npm run build:web
```
Résultat: Dossier `dist/` avec les fichiers web

### Option 2: APK Android (Recommandé pour S24 Ultra)

#### 1. Installer EAS CLI
```bash
npm install -g eas-cli
```

#### 2. Se connecter à Expo
```bash
eas login
```

#### 3. Configurer le projet
```bash
eas build:configure
```

#### 4. Créer un APK
```bash
eas build --platform android --profile preview
```

#### 5. Télécharger et Installer
- Attendez la fin du build (environ 10-15 minutes)
- Un lien de téléchargement sera fourni
- Téléchargez l'APK sur votre S24 Ultra
- Installez-le (autorisez les installations depuis sources inconnues si demandé)

---

## ⚙️ Configuration Production

### Variables d'Environnement
Les variables Supabase sont déjà configurées dans `app.json`:
- ✅ `supabaseUrl`
- ✅ `supabaseAnonKey`

### Build pour App Store (iOS)
```bash
eas build --platform ios --profile preview
```
**Note:** Nécessite un compte Apple Developer ($99/an)

---

## 📊 Fonctionnalités de l'Application

### Dashboard (Onglet par défaut)
- Filtre par année (2025, 2027...)
- Filtre par mois (Jan, Feb, Mar...)
- Statistiques en temps réel
- Chips de statut optimisés pour S24 Ultra

### Investments
- Recherche par référence (exacte)
- Recherche par date (DD/MM/YYYY)
- Tri par date, référence, montant
- CRUD complet des investissements

### Charts
- Sélection d'année (2025 en premier)
- Sélection multiple de mois
- Graphiques comparatifs
- Visualisation des données

---

## 🔍 Diagnostic des Problèmes

### L'application se ferme immédiatement
**Cause probable:** Erreur JavaScript non gérée

**Solution:**
1. Vérifiez les logs dans Expo Go
2. Redémarrez le serveur avec `npm start -- --clear`
3. Assurez-vous que toutes les dépendances sont installées

### Les données ne s'affichent pas
**Cause probable:** Connexion Supabase

**Solution:**
1. Vérifiez que les credentials Supabase dans `app.json` sont corrects
2. Testez la connexion internet du téléphone
3. Vérifiez les RLS policies dans Supabase

### Performance lente
**Cause probable:** Trop de re-renders

**Solution:**
- Les optimisations ont déjà été appliquées
- Si le problème persiste, limitez les filtres actifs

---

## 📞 Support

### En cas de problème
1. Consultez les logs dans Expo Go (secouer > Dev Menu > Debug)
2. Vérifiez la console du navigateur (si Debug Remote JS activé)
3. Assurez-vous d'être sur le même WiFi

### Test Rapide
```bash
# Terminal 1: Démarrer le serveur
npm run dev

# Terminal 2: Vérifier les erreurs TypeScript
npm run typecheck
```

---

## ✅ Checklist de Déploiement

- [x] Code TypeScript compile sans erreurs
- [x] Corrections des crashes appliquées
- [x] Optimisation des filtres
- [x] Optimisation des chips pour S24 Ultra
- [x] Année et mois dans Dashboard
- [x] Tri des années dans Charts (2025 d'abord)
- [x] Mois décochés par défaut dans Charts
- [ ] Test sur S24 Ultra
- [ ] Build APK créé
- [ ] APK installé sur téléphone

---

**Version:** 1.0.0
**Dernière mise à jour:** Novembre 2025
