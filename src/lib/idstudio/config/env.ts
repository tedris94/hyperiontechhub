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
  return (
    process.env.IDSTUDIO_VERIFY_URL ||
    `${getAppUrl().includes('id.') ? getAppUrl() : `${getAppUrl()}/idstudio`}/verify`
  ).replace(/\/$/, '')
}

export function getStoragePrefix(): string {
  return process.env.IDSTUDIO_STORAGE_PREFIX || 'idstudio'
}

export const IDSTUDIO_ORG_COOKIE = 'idstudio-org'
