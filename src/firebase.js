// Firebase 앱 초기화, Google 로그인 공급자, Firestore 인스턴스 및 관리자 이메일 판별 함수를 정의합니다.

import { initializeApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: 'AIzaSyCwz8-WwT6141R08ItGPUDMqBiCT0Wo6aA',
  authDomain: 'research-archive-site.firebaseapp.com',
  projectId: 'research-archive-site',
  storageBucket: 'research-archive-site.firebasestorage.app',
  messagingSenderId: '207718758478',
  appId: '1:207718758478:web:9b5335de41e57c61f9ab1f',
}

export const ADMIN_EMAIL = 'kjhnet@gmail.com'

export const app = initializeApp(firebaseConfig)
export const auth = getAuth(app)
export const googleProvider = new GoogleAuthProvider()
googleProvider.setCustomParameters({ prompt: 'select_account' })
export const db = getFirestore(app)

/**
 * 로그인한 사용자가 관리자 이메일(소문자 정규화 기준)과 일치하는지 확인합니다.
 */
export function isAdminUser(user) {
  if (!user || !user.email) return false
  return user.email.trim().toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()
}
