import LegalPage from '@/components/idstudio/LegalPage'

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="26 December 2026">
      <p>These terms govern use of Hyperion ID Studio, a proprietary product of Hyperion Tech Hub. By creating a workspace you agree to use the service lawfully and only for identity cards you are authorized to issue.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Accounts and workspaces</h2>
      <p>You are responsible for workspace users, cardholder data accuracy, and keeping login credentials confidential. Hyperion may suspend a workspace that is abused or used to impersonate another organization.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Plans</h2>
      <p>Published monthly and yearly prices are in Nigerian Naira. Plan limits apply to cardholders in a workspace. Online checkout may be arranged with Hyperion until self-serve billing is enabled.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Acceptable use</h2>
      <p>Do not upload unlawful content, forge government credentials, or use verification links to mislead the public. You must have a lawful basis to store photographs, signatures, and personal data.</p>
      <p>Contact: hello@hyperiontechhub.com</p>
    </LegalPage>
  )
}
