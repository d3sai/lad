// Публічна конфігурація веб-застосунку Firebase (не секрет: доступ до даних обмежують правила Firestore).
export const firebaseConfig = {
  apiKey: 'AIzaSyAfcA2nEFD8x5GwfeCjHohjf4LWqKNpImI',
  authDomain: 'ilad-3efc8.firebaseapp.com',
  projectId: 'ilad-3efc8',
  appId: '1:563893369889:web:f14b6570f0adf9e6667760',
};
export const CLOUD_ENABLED = Boolean(firebaseConfig.apiKey);
