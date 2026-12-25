import type { ReactNode } from 'react'

interface AvatarProps {
  seed?: string
  size?: 'normal' | 'tiny' | 'small' | 'large'
}

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  wide?: boolean
}

export function Avatar({ seed, size = 'normal' }: AvatarProps) {
  return (
    <img
      className={`avatar avatar-${size}`}
      src={`https://api.dicebear.com/9.x/avataaars/svg?seed=${encodeURIComponent(seed || 'friend')}`}
      alt=""
      loading="lazy"
    />
  )
}

export function Modal({ title, onClose, children, wide = false }: ModalProps) {
  return (
    <div className="modal-scrim" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className={`modal-card${wide ? ' modal-wide' : ''}`} role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close" type="button" aria-label="Close dialog" onClick={onClose}>×</button>
        <h2 id="modal-title">{title}</h2>
        {children}
      </section>
    </div>
  )
}
