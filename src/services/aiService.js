// Vercel 서버리스 API(/api/analyze)를 호출해 서버에 보관된 Gemini API로 연구 데이터를 분석합니다.

import { auth } from '../firebase'

/**
 * 서버 API 상태와 GEMINI_API_KEY 설정 여부를 안전하게 확인합니다.
 */
export async function checkAiServerStatus() {
  try {
    const response = await fetch('/api/analyze', { method: 'GET' })
    const contentType = response.headers.get('content-type') || ''
    if (!response.ok || !contentType.includes('application/json')) {
      return {
        available: false,
        configured: false,
        reason: 'Vercel 배포 환경(또는 vercel dev)에서 서버 API가 동작합니다.',
      }
    }
    const data = await response.json()
    return {
      available: true,
      configured: Boolean(data.configured),
      model: data.model || 'gemini-3.5-flash-lite',
    }
  } catch {
    return {
      available: false,
      configured: false,
      reason: '서버 API 연결 상태를 확인할 수 없습니다.',
    }
  }
}

/**
 * 현재 로그인한 사용자의 Firebase ID 토큰과 함께 연구실 데이터를 전송해 AI 분석 및 후속 업무를 도출합니다.
 */
export async function requestLabAiAnalysis({ scope, focusPrompt, context }) {
  const currentUser = auth.currentUser
  if (!currentUser) {
    throw new Error('AI 분석을 실행하려면 연구실 계정으로 로그인해야 합니다.')
  }

  const idToken = await currentUser.getIdToken()
  const response = await fetch('/api/analyze', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({
      scope,
      focusPrompt,
      context,
    }),
  })

  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) {
    throw new Error(
      'AI 서버 API(/api/analyze)에 연결할 수 없습니다. GitHub 푸시 후 Vercel 배포 주소에서 실행하거나 로컬에서 vercel dev를 사용해 주세요.',
    )
  }

  const data = await response.json()
  if (!response.ok) {
    throw new Error(
      data?.error || `AI 분석 요청이 실패했습니다. (${response.status})`,
    )
  }

  return data
}
