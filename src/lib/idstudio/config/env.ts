export type DeploymentMode = 'SAAS' | 'DEDICATED'

export function getDeploymentMode(): DeploymentMode {
  const mode = (process.env.IDSTUDIO_DEPLOYMENT_MODE || 'SAAS').toUpperCase()
  return mode === 'DEDICATED' ? 'DEDICATED' : 'SAAS'
}

export function getPrimaryOrgId(): string | null {
  return process.env.IDSTUDIO_PRIMARY_ORG_ID || null
}

export function getAppUrl(): string {
  const fallback =
    process.env.NODE_ENV === 'production'
      ? 'https://www.hyperiontechhub.com'
      : 'http://localhost:3000'
  return (
    process.env.IDSTUDIO_APP_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    fallback
  ).replace(/\/$/, '')
}

export function getVerifyBaseUrl(): string {
  if (process.env.IDSTUDIO_VERIFY_URL) return process.env.IDSTUDIO_VERIFY_URL.replace(/\/$/, '')
  const app = getAppUrl()
  if (app.includes('localhost') || app.includes('127.0.0.1')) return `${app}/idstudio/verify`
  if (app.includes('idstudio.') || app.includes('://id.')) return `${app.replace(/\/$/, '')}/verify`
  if (process.env.NODE_ENV === 'production') return 'https://idstudio.hyperiontechhub.com/verify'
  return `${app}/idstudio/verify`
}

export function getStoragePrefix(): string {
  return process.env.IDSTUDIO_STORAGE_PREFIX || 'idstudio'
}

export const IDSTUDIO_ORG_COOKIE = 'idstudio-org'
