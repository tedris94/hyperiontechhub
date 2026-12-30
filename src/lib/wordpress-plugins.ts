import wordpressPlugins from '@/content/wordpress-plugins.json'

export type WordPressPlugin = (typeof wordpressPlugins.plugins)[number]
export type WordPressLiveSite = (typeof wordpressPlugins.liveSites)[number]

export function getWordPressPluginPage() {
  return wordpressPlugins.page
}

export function getWordPressPlugins(): WordPressPlugin[] {
  return wordpressPlugins.plugins
}

export function getFeaturedWordPressPlugins(): WordPressPlugin[] {
  return wordpressPlugins.plugins.filter((plugin) => plugin.featured)
}

export function getWordPressLiveSites(): WordPressLiveSite[] {
  return wordpressPlugins.liveSites
}
