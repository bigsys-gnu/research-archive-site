// 관리자 전용: Gemini API 키를 이 브라우저의 localStorage에만 저장·삭제하는 설정 창입니다.

import { Eye, EyeOff, KeyRound, ShieldAlert, Trash2, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ERROR_MESSAGES,
  getStoredApiKey,
  removeApiKey,
  saveApiKey,
} from '../services/geminiService'

export default function GeminiKeyModal({ onClose, onChange, notice }) {
  const [hasKey, setHasKey] = useState(() => Boolean(getStoredApiKey()))
  const [keyInput, setKeyInput] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSave = (event) => {
    event.preventDefault()
    const key = keyInput.trim()
    if (!key) {
      setMessage({ type: 'error', text: 'API 키를 입력해 주세요.' })
      return
    }
    if (/\s/.test(key)) {
      setMessage({
        type: 'error',
        text: '키에 공백이나 줄바꿈이 섞여 있습니다. 키만 정확히 다시 붙여넣어 주세요.',
      })
      return
    }
    if (!saveApiKey(key)) {
      setMessage({ type: 'error', text: ERROR_MESSAGES.storage })
      return
    }
    setKeyInput('')
    setShowKey(false)
    setHasKey(true)
    setMessage({ type: 'success', text: '이 브라우저에 키를 저장했습니다.' })
    onChange?.(true)
  }

  const handleRemove = () => {
    removeApiKey()
    setHasKey(false)
    setKeyInput('')
    setMessage({ type: 'success', text: '저장된 키를 삭제했습니다.' })
    onChange?.(false)
  }

  // 헤더의 blur 효과 등 부모 스타일에 갇히지 않도록 화면(body)에 바로 띄웁니다.
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-key-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2
            id="gemini-key-modal-title"
            className="inline-flex items-center gap-2 text-base font-bold text-slate-900"
          >
            <KeyRound className="h-4 w-4 text-violet-600" />
            AI 설정 (Gemini API 키)
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {notice && (
          <p className="mt-3 rounded-lg bg-violet-50 p-2.5 text-xs font-medium text-violet-800">
            {notice}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2 text-sm">
          <span className="text-slate-600">현재 상태:</span>
          {hasKey ? (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
              키 저장됨
            </span>
          ) : (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
              미설정
            </span>
          )}
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-3">
          <label className="block text-xs font-medium text-slate-700">
            Gemini API 키
            <div className="relative mt-1">
              <input
                type={showKey ? 'text' : 'password'}
                autoComplete="off"
                spellCheck={false}
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                placeholder={
                  hasKey
                    ? '새 키로 바꿀 때만 입력하세요'
                    : 'AI Studio에서 복사한 키를 붙여넣으세요'
                }
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-10 pl-3 text-sm focus:border-violet-400 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? '키 숨기기' : '키 보기'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </label>

          {message.text && (
            <p
              role="status"
              className={`text-xs font-medium ${
                message.type === 'error' ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              {message.text}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="rounded-lg bg-violet-700 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-violet-800"
            >
              브라우저에 저장
            </button>
            <button
              type="button"
              onClick={handleRemove}
              disabled={!hasKey}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
              저장된 키 삭제
            </button>
          </div>
        </form>

        <p className="mt-4 rounded-lg bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
          API 키는 이 브라우저에만 저장되며 GitHub나 서버로 전송되지 않습니다.
          다른 PC·스마트폰에서는 다시 입력해야 합니다.
        </p>

        <div className="mt-4 text-xs leading-relaxed text-slate-700">
          <p className="font-semibold text-slate-900">무료 API 키 발급 방법</p>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5">
            <li>
              주소창에 aistudio.google.com 을 입력해 들어가고, 구글 계정으로
              로그인합니다.
            </li>
            <li>왼쪽 메뉴(또는 오른쪽 위)의 “Get API key”를 누릅니다.</li>
            <li>“API 키 만들기(Create API key)” 버튼을 누릅니다.</li>
            <li>만들어진 키 옆의 복사 버튼을 누릅니다.</li>
            <li>
              이 창의 입력란에 붙여넣고 “브라우저에 저장”을 누르면 끝입니다.
            </li>
          </ol>
          <p className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 p-2.5 font-medium text-amber-800">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              발급받은 키는 Antigravity 채팅창이나 다른 AI 채팅창, 메신저에 절대
              붙여넣지 마세요. 이 웹사이트의 “AI 설정” 창에만 직접 입력하세요.
            </span>
          </p>
        </div>
      </div>
    </div>,
    document.body,
  )
}
