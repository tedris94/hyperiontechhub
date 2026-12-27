import LegalPage from '@/components/idstudio/LegalPage'

export default function SecurityPage() {
  return (
    <LegalPage title="Security" updated="26 December 2026">
      <p>Hyperion ID Studio isolates each organization workspace. Product APIs require an authenticated session and enforce role permissions before reading or changing staff, designs, or cards.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Card verification</h2>
      <p>Each issued card carries a unique verification token and QR code. A scan opens the public verification page for that card without exposing unrelated workspace records.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Files and signatures</h2>
      <p>Photographs and signatures are stored as organization-owned assets. Private file bytes are not returned in product JSON responses. Uploads are limited to JPEG, PNG, and WebP images.</p>
      <h2 className="font-display text-xl font-bold text-[#1B1C1E]">Reporting</h2>
      <p>Report a suspected vulnerability or lost-card incident to hello@hyperiontechhub.com. Include the workspace name and, if relevant, the card verification link.</p>
    </LegalPage>
  )
}
