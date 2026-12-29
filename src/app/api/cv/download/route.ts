import { readFile } from 'fs/promises'
import path from 'path'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const filePath = path.join(process.cwd(), 'public', 'cv', 'Idris-Bala-Usman-CV.pdf')
  const file = await readFile(filePath)
  return new NextResponse(file, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'attachment; filename="Idris-Bala-Usman-CV.pdf"',
      'Cache-Control': 'public, max-age=0, must-revalidate',
    },
  })
}
