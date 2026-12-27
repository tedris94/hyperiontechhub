'use client'

import { useEffect, useState } from 'react'
import { STARTER_BACK, STARTER_FRONT, CARD_H, CARD_W } from '@/lib/idstudio/designs'
import { resolveText, type CardBindContext } from '@/lib/idstudio/bindings'
import type { DesignElement } from '@/lib/idstudio/schemas'
import { sampleVerifyUrl } from '@/lib/productOrigins'

const SAMPLE_PHOTO = '/idstudio/samples/dummy-holder.svg'

const SAMPLE_BACK: DesignElement[] = STARTER_BACK.map((item) => {
  const next = { ...item }
  if (next.bgColor === '#008751') next.bgColor = next.id === 'ng-green-band' ? '#4F6AFF' : '#1A2BC2'
  if (next.bgColor === '#F4F7F2') next.bgColor = '#F4F7FF'
  if (next.color === '#008751') next.color = '#1A2BC2'
  return next
})

const SAMPLE_BIND: CardBindContext = {
  employee: {
    name: 'AMINA BELLO',
    id: 'HT-EMP-001',
    jobTitle: 'Operations Officer',
    department: 'Operations',
    email: 'amina.bello@example.com',
    phone: '08030000000',
    address: 'Garki, Abuja Municipal, FCT',
    emergencyContact: 'Musa Bello · 08031112222',
    photoUrl: SAMPLE_PHOTO,
    signatureUrl: '',
    custom: {},
  },
  org: {
    name: 'Hyperion Technologies Ltd.',
    address: 'Abuja, Nigeria',
    phone: '',
    email: '',
    website: '',
    logoUrl: '',
    authorizedSignatureUrl: '',
    authorizedOfficerName: 'Authorised Officer',
  },
  card: {
    number: 'HT-CARD-001',
    issued: '01/09/2026',
    expiry: '31/08/2027',
    verifyUrl: 'https://idstudio.hyperiontechhub.com/verify/sample-ht-emp-001',
  },
}

function ElementView({ el, bind }: { el: DesignElement; bind: CardBindContext }) {
  if (el.visible === false) return null
  const style: React.CSSProperties = {
    position: 'absolute',
    left: el.x,
    top: el.y,
    width: el.width,
    height: el.height,
    opacity: el.opacity ?? 1,
    zIndex: el.zIndex,
  }
  if (el.type === 'shape' || el.type === 'line') {
    return <div style={{ ...style, background: el.bgColor, borderRadius: el.borderRadius }} />
  }
  if (el.type === 'text') {
    return (
      <div
        style={{
          ...style,
          color: el.color,
          fontSize: el.fontSize,
          fontWeight: el.fontWeight as number,
          fontFamily: el.fontFamily || 'Inter',
          display: 'flex',
          alignItems: 'center',
          justifyContent: el.align === 'center' ? 'center' : el.align === 'right' ? 'flex-end' : 'flex-start',
          textAlign: (el.align as 'left') || 'left',
          lineHeight: 1.1,
          overflow: 'hidden',
        }}
      >
        {resolveText(el.content, el.binding, bind, el.placeholder)}
      </div>
    )
  }
  if (el.type === 'photo') {
    return <img src={bind.employee.photoUrl} alt="Sample cardholder" style={{ ...style, objectFit: 'cover', borderRadius: el.borderRadius }} />
  }
  if (el.type === 'logo') {
    return (
      <div style={{ ...style, background: '#fff', borderRadius: el.borderRadius, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#1A2BC2', fontSize: 9, fontWeight: 800 }}>
        HT
      </div>
    )
  }
  if (el.type === 'qr') {
    return <img src={`/api/idstudio/v1/qr?value=${encodeURIComponent(bind.card.verifyUrl)}`} alt="Verification QR code" style={{ ...style, background: '#fff' }} />
  }
  if (el.type === 'barcode') {
    return <div style={{ ...style, background: 'repeating-linear-gradient(90deg,#111 0 2px,#fff 2px 4px,#111 4px 5px,#fff 5px 8px)' }} />
  }
  return null
}

export default function SampleCardPreview({
  side,
  width = 220,
  className = '',
}: {
  side: 'front' | 'back'
  width?: number
  className?: string
}) {
  const scale = width / CARD_W
  const elements = [...(side === 'front' ? STARTER_FRONT : SAMPLE_BACK)].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0))
  const [verifyUrl, setVerifyUrl] = useState(SAMPLE_BIND.card.verifyUrl)
  useEffect(() => {
    setVerifyUrl(sampleVerifyUrl())
  }, [])
  const bind = { ...SAMPLE_BIND, card: { ...SAMPLE_BIND.card, verifyUrl } }
  return (
    <div className={className} style={{ width, height: CARD_H * scale }}>
      <div
        style={{
          width: CARD_W,
          height: CARD_H,
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 16,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
          boxShadow: '0 24px 50px rgba(0,0,0,0.28)',
        }}
      >
        {elements.map((el) => (
          <ElementView key={el.id} el={el} bind={bind} />
        ))}
      </div>
    </div>
  )
}
