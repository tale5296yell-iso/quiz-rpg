// モーダル（設定、隠しパネル、確かめの画面）。設定は窓の見た目（M9 の D1）、大人の隠しパネルは今の明るい見た目

import type { ReactNode } from 'react'
import { useDialogBack } from '../effects/useDeviceBack.ts'
import { Window } from './Window.tsx'

export type ModalProps = {
  readonly title: ReactNode
  readonly children: ReactNode
  readonly onClose?: () => void
  readonly closeLabel?: ReactNode
  /** 上の［✕］の読み上げの名前（window のとき。あれば、見出しの横に［✕］を固定で出す） */
  readonly closeAria?: string
  /** window：深い藍の窓（子どもが見る画面）。plain：明るい板（大人向け） */
  readonly tone?: 'window' | 'plain'
}

export function Modal({
  title,
  children,
  onClose,
  closeLabel,
  closeAria,
  tone = 'plain',
}: ModalProps) {
  useDialogBack(onClose ?? null)
  if (tone === 'window') {
    return (
      <div className="qmodal">
        <Window className="qmodal-win" role="dialog" ariaModal>
          {/* 見出しと［✕］は窓の上に固定（下まで スクロールしなくても 閉じられる。ユーザーの指摘） */}
          <div className="qmodal-headbar">
            <h2 className="qmodal-title">{title}</h2>
            {onClose !== undefined && closeAria !== undefined ? (
              <button type="button" onClick={onClose} className="qmodal-x" aria-label={closeAria}>
                ✕
              </button>
            ) : null}
          </div>
          {children}
          {onClose !== undefined ? (
            <button type="button" onClick={onClose} className="cbtn cbtn-primary cbtn-wide">
              {closeLabel}
            </button>
          ) : null}
        </Window>
      </div>
    )
  }
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-stone-900/50 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90dvh] w-full max-w-[480px] flex-col gap-3 overflow-y-auto rounded-t-3xl border-2 border-[var(--wood)] bg-[#fbf3dc] p-4 sm:rounded-3xl"
      >
        <h2 className="text-ui text-xl font-bold">{title}</h2>
        {children}
        {onClose !== undefined ? (
          <button
            type="button"
            onClick={onClose}
            className="text-ui min-h-14 rounded-2xl border-2 border-[var(--wood)] bg-[var(--parchment)] text-lg font-bold shadow-[0_3px_0_var(--wood-dark)]"
          >
            {closeLabel}
          </button>
        ) : null}
      </div>
    </div>
  )
}

export type ConfirmDialogProps = {
  readonly message: string
  readonly yes: string
  readonly no: string
  readonly onYes: () => void
  readonly onNo: () => void
}

/** 確かめの画面（大人向け。D27） */
export function ConfirmDialog({ message, yes, no, onYes, onNo }: ConfirmDialogProps) {
  useDialogBack(onNo)
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-[400px] rounded-2xl bg-white p-4"
      >
        <p className="mb-4 text-base">{message}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onNo}
            className="min-h-14 rounded-xl border-2 border-stone-300 font-bold"
          >
            {no}
          </button>
          <button
            type="button"
            onClick={onYes}
            className="min-h-14 rounded-xl bg-rose-600 font-bold text-white"
          >
            {yes}
          </button>
        </div>
      </div>
    </div>
  )
}
