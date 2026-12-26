export type JobName =
  | 'card.generate.bulk'
  | 'employee.import'
  | 'card.render.pdf'
  | 'email.send'
  | 'webhook.deliver'

export interface JobPayload {
  name: JobName
  organizationId: string
  data: Record<string, unknown>
}

export interface JobQueue {
  enqueue(job: JobPayload): Promise<{ id: string }>
}

type Handler = (job: JobPayload) => Promise<void>

const handlers = new Map<JobName, Handler>()

export function registerJobHandler(name: JobName, handler: Handler) {
  handlers.set(name, handler)
}

/** In-process queue for Phase 1–5; swap for Redis/BullMQ when REDIS_URL is set. */
export class InProcessJobQueue implements JobQueue {
  async enqueue(job: JobPayload): Promise<{ id: string }> {
    const id = `job_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    const handler = handlers.get(job.name)
    // Generation is also awaited by startCardGeneration; keep handler registration for retries.
    if (!handler) console.warn('[idstudio.queue] No handler for', job.name)
    return { id }
  }
}

let queue: JobQueue | null = null

export function getJobQueue(): JobQueue {
  if (!queue) queue = new InProcessJobQueue()
  return queue
}
