# 📱 Guide Complet : Créer votre APK Investment Tracker

Ce guide vous explique comment créer un fichier APK de votre application Investment Tracker pour l'installer sur votre Samsung S24 Ultra.

---

## 📋 **PRÉREQUIS**

Avant de commencer, assurez-vous d'avoir :
- ✅ Node.js installé sur votre ordinateur
- ✅ Le projet téléchargé sur votre machine locale
- ✅ Une connexion Internet stable

---

## 🚀 **MÉTHODE 1 : Build APK avec EAS Build (RECOMMANDÉ)**

### **Étape 1 : Installer EAS CLI**

Ouvrez un terminal et exécutez :

```bash
npm install -g eas-cli
```

Vérifiez l'installation :
```bash
eas --version
```

### **Étape 2 : Se connecter à Expo**

```bash
eas login
```

**Si vous n'avez pas de compte Expo, créez-en un (gratuit) :**
```bash
eas register
```

### **Étape 3 : Naviguer vers votre projet**

```bash
cd /chemin/vers/votre/projet
```

### **Étape 4 : Lancer le build APK**

Pour créer une APK de test (preview) :

```bash
eas build --platform android --profile preview
```

**Ce qui va se passer :**
1. EAS va vous demander si vous voulez créer un nouveau projet → Répondez **Oui**
2. EAS va générer automatiquement un keystore (certificat Android)
3. Le build va commencer sur les serveurs Expo (cloud)
4. Vous recevrez un lien pour suivre la progression

⏱️ **Durée : 10-20 minutes**

### **Étape 5 : Télécharger l'APK**

Une fois le build terminé :
1. Vous recevrez un **lien de téléchargement** dans le terminal
2. Ou allez sur : https://expo.dev/accounts/[votre-compte]/projects/investment-tracker/builds
3. Cliquez sur le build le plus récent
4. Téléchargez le fichier **APK**

### **Étape 6 : Installer l'APK sur votre S24 Ultra**

**Option A : Via câble USB**
1. Connectez votre S24 Ultra à votre PC
2. Copiez le fichier APK sur votre téléphone
3. Sur le téléphone, ouvrez **Mes Fichiers**
4. Localisez l'APK et tapez dessus
5. Autorisez l'installation depuis des sources inconnues si demandé
6. Installez l'application

**Option B : Via QR Code**
1. Sur le site Expo, scannez le QR code affiché
2. Téléchargez directement l'APK sur votre téléphone
3. Installez-la

---

## 🏗️ **MÉTHODE 2 : Build Local (AVANCÉ)**

⚠️ **Cette méthode nécessite Android Studio et est plus complexe**

### **Prérequis supplémentaires :**
- Android Studio installé
- SDK Android configuré
- Variable d'environnement ANDROID_HOME configurée

### **Commandes :**

```bash
# Installer les dépendances
npm install

# Pré-build
npx expo prebuild --platform android

# Build local
cd android
./gradlew assembleRelease
```

L'APK sera générée dans :
```
android/app/build/outputs/apk/release/app-release.apk
```

---

## 🔧 **CONFIGURATION DU PROJET**

Les fichiers suivants ont été configurés pour vous :

### **app.json**
```json
{
  "name": "Investment Tracker",
  "slug": "investment-tracker",
  "version": "1.0.0",
  "android": {
    "package": "com.investmenttracker.app",
    "versionCode": 1
  }
}
```

### **eas.json**
```json
{
  "build": {
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  }
}
```

---

## 📊 **PROFILS DE BUILD**

### **Preview (Recommandé pour tester)**
```bash
eas build --platform android --profile preview
```
- ✅ Génère une APK installable
- ✅ Idéal pour tester sur votre téléphone
- ✅ Ne nécessite pas de compte Google Play

### **Production (Pour publier sur Play Store)**
```bash
eas build --platform android --profile production
```
- 📦 Génère un AAB (Android App Bundle)
- �� Format requis pour Google Play Store
- 🔒 Optimisé et signé pour la production

---

## 🆓 **PLAN GRATUIT EAS**

Le plan gratuit Expo inclut :
- ✅ **30 builds par mois** (Android + iOS combinés)
- ✅ Builds sur serveurs cloud (pas besoin de Mac pour iOS)
- ✅ Stockage des builds pendant 30 jours
- ✅ Génération automatique de certificats

---

## ❓ **DÉPANNAGE**

### **Erreur : "eas: command not found"**
```bash
npm install -g eas-cli
```

### **Erreur : "Not logged in"**
```bash
eas login
```

### **Build échoue avec erreur de certificat**
```bash
eas credentials --platform android
```
Puis supprimez et régénérez les credentials.

### **APK ne s'installe pas sur le téléphone**
1. Allez dans **Paramètres → Sécurité**
2. Activez **Sources inconnues** ou **Installer des applications inconnues**
3. Autorisez votre navigateur ou gestionnaire de fichiers

---

## 🔐 **SÉCURITÉ**

⚠️ **Important :**
- Les clés Supabase dans `app.json` sont les clés **publiques** (anon key)
- C'est normal qu'elles soient visibles
- Les données sont protégées par les Row Level Security (RLS) policies dans Supabase
- Ne partagez JAMAIS votre `SUPABASE_SERVICE_ROLE_KEY` (elle n'est pas dans ce projet)

---

## 📲 **DISTRIBUTION**

### **Partager l'APK avec d'autres utilisateurs**

1. **Via lien direct :**
   - Uploadez l'APK sur Google Drive, Dropbox, ou votre serveur
   - Partagez le lien

2. **Via EAS :**
   - Les builds restent accessibles 30 jours sur expo.dev
   - Partagez le lien du build

3. **Via Google Play Store :**
   - Créez un compte développeur Google Play (99$ one-time)
   - Utilisez `eas build --profile production`
   - Suivez le processus de soumission

---

## 🎯 **COMMANDES RAPIDES**

```bash
# Se connecter
eas login

# Build APK de test
eas build --platform android --profile preview

# Voir les builds
eas build:list

# Voir les logs d'un build
eas build:view [BUILD_ID]

# Annuler un build en cours
eas build:cancel
```

---

## 📚 **RESSOURCES**

- [Documentation EAS Build](https://docs.expo.dev/build/introduction/)
- [Guide APK vs AAB](https://docs.expo.dev/build-reference/apk/)
- [Gérer les credentials Android](https://docs.expo.dev/app-signing/app-credentials/)
- [Expo Dashboard](https://expo.dev/)

---

## ✅ **CHECKLIST FINALE**

Avant de créer votre APK, vérifiez :

- [ ] ✅ EAS CLI installé (`eas --version`)
- [ ] ✅ Connecté à Expo (`eas whoami`)
- [ ] ✅ Dans le dossier du projet
- [ ] ✅ Fichiers `app.json` et `eas.json` configurés
- [ ] ✅ Application testée dans Expo Go
- [ ] ✅ Connexion Internet stable

**Puis lancez :**
```bash
eas build --platform android --profile preview
```

---

## 🎉 **C'EST PARTI !**

Une fois votre APK créée et installée, vous aurez une application autonome qui fonctionne sans Expo Go !

**Bon build !** 🚀
