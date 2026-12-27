import fallbackJson from '@/content/site-content.json'
import {
  requirementsToPayload,
  responsibilitiesToPayload,
  slugFromJobTitle,
  toJobResponse,
} from '@/lib/jobApi'
import { getPayloadSingleton } from '@/lib/payload'

type SampleJob = (typeof fallbackJson.careers.openings.jobs)[number]

export async function seedSampleJobsIfEmpty(): Promise<{
  seeded: boolean
  jobs: ReturnType<typeof toJobResponse>[]
  created: number
}> {
  const payload = await getPayloadSingleton()
  const existing = await payload.find({
    collection: 'jobs',
    limit: 1,
    overrideAccess: true,
  })

  if (existing.totalDocs > 0) {
    const all = await payload.find({
      collection: 'jobs',
      limit: 500,
      sort: '-createdAt',
      overrideAccess: true,
    })
    return {
      seeded: false,
      jobs: all.docs.map(toJobResponse),
      created: 0,
    }
  }

  const samples = fallbackJson.careers.openings.jobs as SampleJob[]
  const createdDocs = []

  for (const sample of samples) {
    const slug = slugFromJobTitle(sample.title)
    const doc = await payload.create({
      collection: 'jobs',
      data: {
        title: sample.title,
        slug,
        department: sample.department,
        location: sample.location,
        type: sample.type,
        salaryRange: sample.salary || undefined,
        description: sample.description,
        requirements: requirementsToPayload(sample.requirements ?? []),
        responsibilities: responsibilitiesToPayload(sample.responsibilities ?? []),
        postedDate: new Date().toISOString(),
        status: 'active',
      },
      overrideAccess: true,
    })
    createdDocs.push(doc)
  }

  return {
    seeded: true,
    jobs: createdDocs.map(toJobResponse),
    created: createdDocs.length,
  }
}
