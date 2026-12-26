// Vercel 서버리스 함수로서 Firebase 로그인 토큰을 검증하고 서버 환경변수의 Gemini API를 안전하게 호출합니다.

import { ADMIN_EMAIL, firebaseConfig } from '../src/firebase.js'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

/**
 * Firebase Identity Toolkit REST API로 클라이언트가 보낸 ID 토큰을 검증하고 이메일을 추출합니다.
 */
async function verifyFirebaseIdToken(idToken) {
  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    },
  )

  if (!response.ok) {
    return null
  }

  const data = await response.json()
  const userInfo = data?.users?.[0]
  if (!userInfo || !userInfo.email || !userInfo.emailVerified) {
    return null
  }

  return {
    email: userInfo.email.trim().toLowerCase(),
    displayName: userInfo.displayName || '',
  }
}

/**
 * 관리자 또는 Firestore lab_members에 등록된 활성 연구원인지 확인합니다.
 */
async function checkLabAuthorization(email, idToken) {
  if (email === ADMIN_EMAIL.trim().toLowerCase()) {
    return { authorized: true, role: 'admin' }
  }

  const docUrl = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/lab_members/${encodeURIComponent(email)}`
  const response = await fetch(docUrl, {
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  })

  if (!response.ok) {
    return { authorized: false, role: 'visitor' }
  }

  const docData = await response.json()
  const isActive = docData?.fields?.active?.booleanValue === true
  return {
    authorized: isActive,
    role: isActive ? 'member' : 'visitor',
  }
}

/**
 * Gemini 모델이 반환한 JSON 문자열을 안전하게 파싱합니다.
 */
function parseGeminiJson(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim()

  const parsed = JSON.parse(cleaned)
  return {
    overview: String(parsed.overview || ''),
    progressHighlights: Array.isArray(parsed.progressHighlights)
      ? parsed.progressHighlights.map(String)
      : [],
    risksAndGaps: Array.isArray(parsed.risksAndGaps)
      ? parsed.risksAndGaps.map(String)
      : [],
    paperRecommendations: Array.isArray(parsed.paperRecommendations)
      ? parsed.paperRecommendations.map(String)
      : [],
    suggestedTasks: Array.isArray(parsed.suggestedTasks)
      ? parsed.suggestedTasks.map((task) => ({
          title: String(task?.title || '').trim(),
          description: String(task?.description || '').trim(),
          assigneeName: String(task?.assigneeName || '미지정').trim(),
          priority: ['높음', '보통', '낮음'].includes(task?.priority)
            ? task.priority
            : '보통',
          dueDateSuggestion: String(task?.dueDateSuggestion || '').trim(),
          relatedTopicTitle: String(task?.relatedTopicTitle || '').trim(),
        }))
      : [],
  }
}

export default async function handler(req, res) {
  const geminiApiKey = process.env.GEMINI_API_KEY
  const modelName = process.env.GEMINI_MODEL || DEFAULT_MODEL

  if (req.method === 'GET') {
    return res.status(200).json({
      ok: true,
      configured: Boolean(geminiApiKey),
      model: modelName,
    })
  }

  if (req.method !== 'POST') {
    return res.status(405).json({
      error: '허용되지 않은 요청 방식입니다. POST 요청만 지원합니다.',
    })
  }

  if (!geminiApiKey) {
    return res.status(503).json({
      code: 'ai/missing-api-key',
      error:
        'Vercel 서버 환경변수에 GEMINI_API_KEY가 아직 설정되지 않았습니다. Vercel 프로젝트 Settings → Environment Variables에 GEMINI_API_KEY를 추가한 뒤 재배포해 주세요.',
    })
  }

  const authHeader = req.headers.authorization || ''
  const idToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : ''

  if (!idToken) {
    return res.status(401).json({
      code: 'ai/unauthorized',
      error: 'AI 분석을 실행하려면 연구실 계정으로 로그인해야 합니다.',
    })
  }

  try {
    const verifiedUser = await verifyFirebaseIdToken(idToken)
    if (!verifiedUser) {
      return res.status(401).json({
        code: 'ai/invalid-token',
        error: '로그인 인증 정보가 유효하지 않습니다. 다시 로그인해 주세요.',
      })
    }

    const permission = await checkLabAuthorization(verifiedUser.email, idToken)
    if (!permission.authorized) {
      return res.status(403).json({
        code: 'ai/forbidden',
        error:
          '등록된 연구원 또는 관리자만 AI 분석 기능을 사용할 수 있습니다. 관리자에게 연구원 이메일 등록을 요청해 주세요.',
      })
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const scope = body?.scope || 'overall'
    const focusPrompt = String(body?.focusPrompt || '').trim()
    const context = body?.context || {}

    const systemInstruction = [
      '당신은 대학/기업 연구실의 시니어 연구 코디네이터이자 논문 멘토입니다.',
      '제공된 연구 주제, 연구원별 업무, 미팅 기록, 축적된 연구 자료, 논문/초고 현황 데이터를 종합 분석하세요.',
      '반드시 한국어로 답변하며, 과장 없이 입력된 데이터에 근거해 구체적이고 실행 가능한 후속 연구 업무를 도출하세요.',
      '출력은 반드시 아래 JSON 형식만 반환하세요:',
      '{',
      '  "overview": "전체 또는 선택 범위의 현재 연구 진행 상황 3~4문장 요약",',
      '  "progressHighlights": ["핵심 진척 사항 1", "핵심 진척 사항 2"],',
      '  "risksAndGaps": ["지연 위험, 미팅 후속 조치 누락, 실험/근거 부족 등 1", "..."],',
      '  "paperRecommendations": ["논문·초고 작성 보완 또는 투고 준비 제안 1", "..."],',
      '  "suggestedTasks": [',
      '    {',
      '      "title": "구체적인 후속 업무 제목",',
      '      "description": "수행 방법 및 참고 자료/미팅 근거",',
      '      "assigneeName": "담당자 이름(데이터에 있는 연구원 또는 미지정)",',
      '      "priority": "높음 | 보통 | 낮음 중 하나",',
      '      "dueDateSuggestion": "YYYY-MM-DD 또는 이번 주 내",',
      '      "relatedTopicTitle": "연관 연구 주제 제목"',
      '    }',
      '  ]',
      '}',
    ].join('\n')

    const userPayload = {
      requestedBy: verifiedUser.email,
      analysisScope: scope,
      focusQuestion:
        focusPrompt ||
        '현재 연구 진행 상황을 요약하고 미팅/자료 기반의 후속 연구 업무 3~5개를 도출해 주세요.',
      labData: context,
    }

    const geminiResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // 키는 URL에 남지 않도록 헤더로만 전달합니다.
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: JSON.stringify(userPayload) }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: 'application/json',
          },
        }),
      },
    )

    if (!geminiResponse.ok) {
      const errorText = await geminiResponse.text()
      return res.status(502).json({
        code: 'ai/upstream-error',
        error: `Gemini API 호출 중 오류가 발생했습니다. (${geminiResponse.status})`,
        detail: errorText.slice(0, 300),
      })
    }

    const geminiData = await geminiResponse.json()
    const rawText =
      geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || ''

    if (!rawText) {
      return res.status(502).json({
        code: 'ai/empty-response',
        error: 'Gemini 모델이 빈 응답을 반환했습니다. 다시 시도해 주세요.',
      })
    }

    const analysis = parseGeminiJson(rawText)
    return res.status(200).json({
      ok: true,
      model: modelName,
      analyzedAt: new Date().toISOString(),
      analysis,
    })
  } catch (error) {
    return res.status(500).json({
      code: 'ai/server-error',
      error: `AI 분석 처리 중 서버 오류가 발생했습니다: ${error?.message || '알 수 없는 오류'}`,
    })
  }
}
