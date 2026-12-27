import LegalPage from '@/components/idstudio/LegalPage'

export default function SupportPage() {
  return (
    <LegalPage title="Support" updated="26 December 2026">
      <p>Hyperion Tech Hub supports organizations using ID Studio to design, issue, print, and verify identity cards.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Get help</h2>
      <p>Email hello@hyperiontechhub.com with your workspace name, the page you were using, and a short description of the issue. Professional and Business plans receive priority handling.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Common tasks</h2>
      <p>Sign in at /idstudio/login. Add staff under Employees, capture holder and authorised signatures, define custom fields in Settings, design the card, then generate and download print files.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Sales</h2>
      <p>For yearly billing, volume onboarding, or an enterprise workspace, contact sales at hello@hyperiontechhub.com.</p>
    </LegalPage>
  )
}
