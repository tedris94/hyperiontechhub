import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import type { ReportCardPayload } from './reportCard'

function ascii(value: unknown): string {
  return String(value ?? '')
    .replace(/[^\x20-\x7E]/g, '?')
    .slice(0, 80)
}

export async function buildReportCardPdf(card: ReportCardPayload): Promise<Uint8Array> {
  const pdf = await PDFDocument.create()
  const page = pdf.addPage([595.28, 841.89])
  const font = await pdf.embedFont(StandardFonts.Helvetica)
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const color = rgb(0.1, 0.17, 0.76)
  let y = 800

  const draw = (text: string, x: number, size = 10, useBold = false) => {
    page.drawText(ascii(text), { x, y, size, font: useBold ? bold : font, color: rgb(0.1, 0.1, 0.1) })
  }

  page.drawText(ascii(card.schoolName), { x: 40, y, size: 16, font: bold, color })
  y -= 18
  draw(`${card.exam}  ${card.year}`, 40, 11, true)
  y -= 22
  draw(`Name: ${card.studentName}`, 40)
  draw(`Class: ${card.className}`, 320)
  y -= 14
  draw(`Reg: ${card.regiNo || '-'}`, 40)
  draw(`Position: ${card.position || '-'}`, 320)
  y -= 24

  const headers = ['Subject', 'CA1', 'CA2', 'CA3', 'Exam', 'Total', 'Grade']
  const xs = [40, 230, 270, 310, 350, 400, 460]
  headers.forEach((h, i) => {
    page.drawText(h, { x: xs[i], y, size: 9, font: bold, color })
  })
  y -= 14

  for (const subject of card.subjects) {
    if (y < 80) break
    const vals = [
      subject.name,
      subject.term1 ?? '',
      subject.term2 ?? '',
      subject.term3 ?? '',
      subject.examScore ?? '',
      subject.score ?? '',
      subject.grade || '',
    ]
    vals.forEach((v, i) => {
      page.drawText(ascii(v), { x: xs[i], y, size: 9, font, color: rgb(0.15, 0.15, 0.15) })
    })
    y -= 13
  }

  y -= 16
  draw(`Total: ${card.totalScore ?? '-'}   Average: ${card.average ?? '-'}   Result: ${card.resultStatus ?? '-'}`, 40, 11, true)
  y -= 20
  draw(`Teacher: ${card.teacherRemark || ''}`, 40, 9)
  y -= 14
  draw(`Principal: ${card.principalRemark || ''}`, 40, 9)

  return pdf.save()
}
