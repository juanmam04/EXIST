export type InputLanguage = 'es' | 'en'

const SPANISH_MARKERS =
  /\b(que|qué|quiero|quisiera|necesito|una|uno|para|con|por|como|cómo|está|esta|este|eso|esa|tengo|hacer|idea|revolucionaria|negocio|usuarios|problema|ayuda|puedo|muy|más|también|pero|sin|sobre|algo|alguien|donde|dónde|cuando|cuándo|porque|porqué|por qué|hola|gracias|buena|mejor|crear|construir|lanzar|app|plataforma|gente|personas|empresa|startup|quieres|puedes|debería|sería|estoy|estás|somos|tienen|hacen|voy|vas|dale|bueno|vale|claro|entonces|además|aunque|desde|hasta|entre|después|antes|siempre|nunca|todavía|ya|solo|sólo|mismo|misma|otro|otra|otros|otras|cada|todo|toda|todos|todas|mucho|poca|pocos|varias|varios)\b/gi

const ENGLISH_MARKERS =
  /\b(the|want|need|build|make|create|idea|revolutionary|users|problem|help|would|could|should|what|how|when|where|something|someone|really|very|also|but|without|about|looking|thinking|trying|start|launch|platform|people|business|startup|better|good|great|please|thanks|hello|maybe|think|know|getting|going|being|have|has|had|will|can|may|might|must|shall|this|that|these|those|with|from|into|through|during|before|after|above|below|between|under|again|further|then|once|here|there|why|who|which|their|they|them|your|yours|our|ours|my|mine|his|her|its)\b/gi

const SPANISH_ARTICLES = /\b(el|la|los|las|un|una|unos|unas|de|del|al|en|y|o|u)\b/i

function browserFallback(): InputLanguage {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('es')) {
    return 'es'
  }
  return 'en'
}

/** Lightweight detection — good enough for think / build prompts */
export function detectInputLanguage(text: string): InputLanguage {
  const lower = text.toLowerCase().trim()
  if (!lower) return browserFallback()

  if (/[áéíóúñ¿¡]/.test(lower)) return 'es'

  const esHits = (lower.match(SPANISH_MARKERS) ?? []).length
  const enHits = (lower.match(ENGLISH_MARKERS) ?? []).length

  if (esHits > enHits) return 'es'
  if (enHits > esHits) return 'en'
  if (SPANISH_ARTICLES.test(lower)) return 'es'

  return browserFallback()
}
