// Публічна конфігурація веб-застосунку Firebase (не секрет: доступ до даних обмежують правила Firestore).
export const firebaseConfig = {
  apiKey: '',
  authDomain: '',
  projectId: '',
  appId: '',
};
export const CLOUD_ENABLED = Boolean(firebaseConfig.apiKey);
