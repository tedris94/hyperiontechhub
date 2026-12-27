import LegalPage from '@/components/idstudio/LegalPage'

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="26 December 2026">
      <p>Hyperion ID Studio is operated by Hyperion Tech Hub. This policy explains how we handle organization, staff, and cardholder information used to design, issue, verify, and print identity cards.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">What we collect</h2>
      <p>We collect account details, organization profile data, employee or student records, photographs, signatures, custom fields you define, card designs, and verification events needed to operate the workspace.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">How we use it</h2>
      <p>Data is used to provide the ID Studio service, generate cards, support QR verification, secure workspaces, and respond to support requests. We do not sell cardholder data.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Your control</h2>
      <p>Organization owners can update, archive, or export staff records from the workspace. Contact Hyperion Tech Hub to request account deletion or a copy of workspace data.</p>
      <p>Questions: hello@hyperiontechhub.com</p>
    </LegalPage>
  )
}
