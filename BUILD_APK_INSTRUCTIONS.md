# SMS Forwarder APK Build Instructions

## ⚠️ Important: Expo GitHub Import doesn't work with Expo Router projects

Expo website का GitHub import feature expo-router projects support नहीं करता।

## ✅ Correct Method: EAS CLI Build

### Option 1: आपके Computer से Build (Recommended)

#### Step 1: Install EAS CLI
```bash
npm install -g eas-cli
```

#### Step 2: Login
```bash
eas login
```
- Username: aksahydaiya
- Password: sGj4H&4rL&SYVUp

#### Step 3: Clone Repository
```bash
git clone https://github.com/DaiyaAkshay/Sms-forwarder-App-Android.git
cd Sms-forwarder-App-Android
```

#### Step 4: Install Dependencies
```bash
npm install
# or
yarn install
```

#### Step 5: Build APK
```bash
eas build --platform android --profile development
```

#### Step 6: Wait & Download
- Build शुरू हो जाएगी (cloud पर)
- 5-10 minutes wait करें
- Terminal में download link आएगा
- या Expo dashboard पर जाकर download करें: https://expo.dev

---

### Option 2: Quick Command (All in One)

```bash
# एक ही command में सब कुछ
git clone https://github.com/DaiyaAkshay/Sms-forwarder-App-Android.git && \
cd Sms-forwarder-App-Android && \
npm install -g eas-cli && \
eas login && \
npm install && \
eas build --platform android --profile development
```

---

## 🎯 Build Profiles Available

**Development Build** (recommended for testing):
```bash
eas build --platform android --profile development
```

**Preview Build**:
```bash
eas build --platform android --profile preview
```

**Production Build**:
```bash
eas build --platform android --profile production
```

---

## 📱 After Build Completes

1. Download APK from provided link
2. Transfer to Android phone
3. Enable "Install from Unknown Sources"
4. Install APK
5. Grant SMS permissions when asked
6. Login with Google
7. Enable SMS forwarding
8. Done! 🎉

---

## 🌐 Web Version (Already Working)

Test online at: https://background-sms-sync.preview.emergentagent.com

---

## 🆘 Troubleshooting

**If build fails:**
1. Make sure you're logged in: `eas whoami`
2. Check Expo account: https://expo.dev/accounts/[your-username]/projects
3. Review build logs on Expo dashboard

**If login fails:**
1. Generate Expo access token: https://expo.dev/settings/access-tokens
2. Use token to login: `eas login --access-token YOUR_TOKEN`

---

## 📊 What's Included

✅ Google OAuth (Emergent)
✅ SMS Reading & Forwarding
✅ Brevo Email Integration
✅ Background Service
✅ Beautiful UI
✅ MongoDB Backend
✅ FastAPI REST API

---

**Credentials:**
- Expo: aksahydaiya / sGj4H&4rL&SYVUp
- Repository: https://github.com/DaiyaAkshay/Sms-forwarder-App-Android
- Backend API: https://background-sms-sync.preview.emergentagent.com/api

**Happy Building! 🚀**
