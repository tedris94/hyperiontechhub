'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

export default function SchoolSettingsPage() {
  const params = useParams()
  const schoolSlug = String(params.schoolSlug || '')
  const [school, setSchool] = useState<Record<string, unknown> | null>(null)
  const [form, setForm] = useState({
    currentTerm: '',
    currentSession: '',
    city: '',
    state: '',
    phone: '',
    email: '',
    address: '',
    settingsNotes: '',
    primaryColor: '#1A2BC2',
    logoUrl: '',
    registrationPrefix: '',
    locale: 'en',
    textDirection: 'ltr',
    reportCardTemplate: 'generic',
    blacklistEnabled: false,
    principalName: '',
    emailSubject: 'Your term result',
    emailBody: '',
    brevoApiKey: '',
    whatsappEnabled: false,
    whatsappToken: '',
    whatsappPhoneNumberId: '',
    whatsappTemplate: '',
  })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    void (async () => {
      const res = await fetch(`/api/edusuite/schools/${encodeURIComponent(schoolSlug)}`)
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to load school')
        return
      }
      const s = data.school
      setSchool(s)
      setForm({
        currentTerm: s.currentTerm || '',
        currentSession: s.currentSession || '',
        city: s.city || '',
        state: s.state || '',
        phone: s.phone || '',
        email: s.email || '',
        address: s.address || '',
        settingsNotes: s.settingsNotes || '',
        primaryColor: s.primaryColor || '#1A2BC2',
        logoUrl: s.logoUrl || '',
        registrationPrefix: s.registrationPrefix || '',
        locale: s.locale || 'en',
        textDirection: s.textDirection || 'ltr',
        reportCardTemplate: s.reportCardTemplate || 'generic',
        blacklistEnabled: Boolean(s.blacklistEnabled),
        principalName: s.principalName || '',
        emailSubject: s.emailer?.subject || 'Your term result',
        emailBody: s.emailer?.bodyTemplate || '',
        brevoApiKey: '',
        whatsappEnabled: Boolean(s.whatsapp?.enabled),
        whatsappToken: '',
        whatsappPhoneNumberId: s.whatsapp?.phoneNumberId || '',
        whatsappTemplate: s.whatsapp?.messageTemplate || '',
      })
    })()
  }, [schoolSlug])

  async function onSave(e: React.FormEvent) {
    e.preventDefault()
    setMessage('')
    setError('')
    const res = await fetch(`/api/edusuite/schools/${encodeURIComponent(schoolSlug)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        currentTerm: form.currentTerm,
        currentSession: form.currentSession,
        city: form.city,
        state: form.state,
        phone: form.phone,
        email: form.email,
        address: form.address,
        settingsNotes: form.settingsNotes,
        primaryColor: form.primaryColor,
        logoUrl: form.logoUrl,
        registrationPrefix: form.registrationPrefix,
        locale: form.locale,
        textDirection: form.textDirection,
        reportCardTemplate: form.reportCardTemplate,
        blacklistEnabled: form.blacklistEnabled,
        principalName: form.principalName,
        emailer: {
          subject: form.emailSubject,
          bodyTemplate: form.emailBody,
          ...(form.brevoApiKey ? { brevoApiKey: form.brevoApiKey } : {}),
          useSmtp: true,
        },
        whatsapp: {
          enabled: form.whatsappEnabled,
          phoneNumberId: form.whatsappPhoneNumberId,
          messageTemplate: form.whatsappTemplate,
          ...(form.whatsappToken ? { accessToken: form.whatsappToken } : {}),
        },
      }),
    })
    const data = await res.json()
    if (!res.ok) {
      setError(data.error || 'Save failed')
      return
    }
    setSchool(data.school)
    setMessage('Settings saved.')
  }

  if (!school && !error) {
    return <p className="text-gray-500">Loading settings…</p>
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="text-2xl font-semibold text-[#1B1C1E]">Settings & config</h2>
        <p className="text-gray-600 mt-1">Branding, report cards, emailer, WhatsApp, and school notes.</p>
      </div>
      {error && <div className="rounded-lg bg-red-50 text-red-700 px-4 py-3 text-sm">{error}</div>}
      {message && <div className="rounded-lg bg-green-50 text-green-700 px-4 py-3 text-sm">{message}</div>}
      <form onSubmit={onSave} className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
        {(
          [
            ['currentTerm', 'Current term'],
            ['currentSession', 'Current session'],
            ['city', 'City'],
            ['state', 'State'],
            ['phone', 'Phone'],
            ['email', 'Email'],
            ['address', 'Address'],
            ['principalName', 'Principal name'],
            ['logoUrl', 'Logo URL'],
            ['registrationPrefix', 'Registration prefix'],
            ['primaryColor', 'Primary colour'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="block text-sm">
            <span className="text-gray-600">{label}</span>
            <input
              className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
              value={form[key]}
              onChange={(e) => setForm((s) => ({ ...s, [key]: e.target.value }))}
            />
          </label>
        ))}
        <label className="block text-sm">
          Report card template
          <select
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={form.reportCardTemplate}
            onChange={(e) => setForm((s) => ({ ...s, reportCardTemplate: e.target.value }))}
          >
            <option value="generic">Generic</option>
            <option value="bos-legacy">BOS English legacy</option>
            <option value="hmis-arabic-rtl">HMIS Arabic RTL</option>
          </select>
        </label>
        <label className="block text-sm">
          Language
          <select
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={form.locale}
            onChange={(e) => setForm((s) => ({ ...s, locale: e.target.value }))}
          >
            <option value="en">English</option>
            <option value="ar">Arabic</option>
          </select>
        </label>
        <label className="block text-sm">
          Text direction
          <select
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={form.textDirection}
            onChange={(e) => setForm((s) => ({ ...s, textDirection: e.target.value }))}
          >
            <option value="ltr">Left to right</option>
            <option value="rtl">Right to left</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.blacklistEnabled}
            onChange={(e) => setForm((s) => ({ ...s, blacklistEnabled: e.target.checked }))}
          />
          Enable payment blacklist for result delivery
        </label>
        <label className="block text-sm">
          Result email subject
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={form.emailSubject}
            onChange={(e) => setForm((s) => ({ ...s, emailSubject: e.target.value }))}
          />
        </label>
        <label className="block text-sm">
          Result email body
          <textarea
            className="mt-1 w-full border rounded-lg px-3 py-2"
            rows={3}
            value={form.emailBody}
            onChange={(e) => setForm((s) => ({ ...s, emailBody: e.target.value }))}
          />
        </label>
        <label className="block text-sm">
          Brevo API key
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2"
            type="password"
            placeholder="Leave blank to keep the saved key"
            value={form.brevoApiKey}
            onChange={(e) => setForm((s) => ({ ...s, brevoApiKey: e.target.value }))}
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.whatsappEnabled}
            onChange={(e) => setForm((s) => ({ ...s, whatsappEnabled: e.target.checked }))}
          />
          Enable WhatsApp result messages
        </label>
        <label className="block text-sm">
          WhatsApp phone number ID
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2"
            value={form.whatsappPhoneNumberId}
            onChange={(e) => setForm((s) => ({ ...s, whatsappPhoneNumberId: e.target.value }))}
          />
        </label>
        <label className="block text-sm">
          WhatsApp access token
          <input
            className="mt-1 w-full border rounded-lg px-3 py-2"
            type="password"
            placeholder="Leave blank to keep the saved token"
            value={form.whatsappToken}
            onChange={(e) => setForm((s) => ({ ...s, whatsappToken: e.target.value }))}
          />
        </label>
        <label className="block text-sm">
          Notes
          <textarea
            className="mt-1 w-full border border-gray-300 rounded-lg px-3 py-2"
            rows={4}
            value={form.settingsNotes}
            onChange={(e) => setForm((s) => ({ ...s, settingsNotes: e.target.value }))}
          />
        </label>
        <button type="submit" className="bg-[#1A2BC2] text-white px-5 py-2 rounded-lg hover:bg-[#0D0D52]">
          Save settings
        </button>
      </form>
    </div>
  )
}
