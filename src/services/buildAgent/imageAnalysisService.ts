import type { BuildContext, ImageAnalysisResult, ImageIntent, StudioChatImage } from '../../types/buildAgent'
import type { StudioState } from '../../types/studio'

function normalize(text: string): string {
  return text.trim().toLowerCase()
}

export function classifyImageIntent(image: StudioChatImage, prompt: string): ImageIntent {
  const name = normalize(image.name)
  const p = normalize(prompt)

  if (/\b(error|bug|broken|crash|roto|arregl|fix|mobile|horrible)\b/.test(p + name)) {
    return 'bug-screenshot'
  }
  if (/\b(sketch|wireframe|boceto|dibujo|rough|mockup)\b/.test(p + name)) {
    return 'wireframe-sketch'
  }
  if (/\b(logo|brand|marca|favicon)\b/.test(p + name)) {
    return 'logo-brand'
  }
  if (/\b(competitor|referencia|como esto|parecido|inspiraci[oó]n|copy|clone)\b/.test(p)) {
    return p.includes('competitor') ? 'competitor-reference' : 'design-reference'
  }
  if (/\b(screenshot|captura|pantalla|app existente)\b/.test(p + name)) {
    return 'existing-app-screenshot'
  }
  if (/\b(producto|content|imagen de producto)\b/.test(p)) {
    return 'product-content'
  }
  if (/\b(estilo|style|premium|dark|landing|ui|diseño|design)\b/.test(p)) {
    return 'design-reference'
  }

  const aspect = image.width && image.height ? image.width / image.height : 1
  if (aspect < 0.6) return 'wireframe-sketch'
  if (name.includes('logo')) return 'logo-brand'
  return 'design-reference'
}

export function extractVisualStyle(intent: ImageIntent, prompt: string): ImageAnalysisResult['visualStyle'] {
  const p = normalize(prompt)
  const premium = /\b(premium|luxury|dark|oscuro|elegante|saas)\b/.test(p) || intent === 'design-reference'
  const playful = /\b(playful|colorido|fun|divertido)\b/.test(p)
  const enterprise = /\b(enterprise|corporate|b2b)\b/.test(p)

  return {
    primaryColors: premium ? ['#0f172a', '#1e293b'] : ['#ffffff', '#f8fafc'],
    accentColors: premium ? ['#3b82f6', '#6366f1'] : playful ? ['#f59e0b', '#ec4899'] : ['#6366f1', '#3b82f6'],
    backgroundStyle: premium ? 'grid' : enterprise ? 'solid' : 'gradient',
    borderRadius: premium ? 'xl' : 'lg',
    cardStyle: premium ? 'glass' : 'bordered',
    buttonStyle: premium ? 'glow' : 'solid',
    typographyFeel: premium ? 'tight modern sans' : 'clean readable sans',
    layoutDensity: premium ? 'compact' : 'comfortable',
    mood: premium ? 'premium' : playful ? 'playful' : enterprise ? 'enterprise' : 'minimal',
    layoutPatterns: premium
      ? ['large hero', 'glass feature cards', 'compact nav', 'gradient background']
      : ['centered hero', '3-column features', 'simple nav'],
    componentShapes: premium ? ['rounded-xl cards', 'pill buttons', 'subtle borders'] : ['rounded-lg cards', 'solid CTA'],
  }
}

export function extractLayoutStructure(intent: ImageIntent, prompt: string): ImageAnalysisResult['layout'] {
  const p = normalize(prompt)
  if (intent === 'wireframe-sketch') {
    return {
      sections: ['header', 'hero', 'content blocks', 'footer'],
      components: ['navigation', 'headline', 'form or CTA', 'card list'],
      navigationStyle: 'top bar',
      heroStyle: 'title + subtitle + button',
    }
  }
  if (/\b(dashboard|admin|panel)\b/.test(p)) {
    return {
      sections: ['sidebar', 'header', 'stats row', 'data table'],
      components: ['nav sidebar', 'metric cards', 'chart placeholder', 'table'],
      navigationStyle: 'left sidebar',
    }
  }
  return {
    sections: ['navigation', 'hero', 'features', 'pricing or CTA', 'footer'],
    components: ['logo + links', 'headline block', 'feature grid', 'pricing cards', 'footer links'],
    navigationStyle: 'horizontal top',
    heroStyle: p.includes('premium') ? 'large centered with gradient' : 'centered with CTA',
  }
}

export function detectBugFromScreenshot(
  image: StudioChatImage,
  previewMode: StudioState['previewMode'],
  prompt: string,
): string | undefined {
  const p = normalize(prompt)
  if (/\b(mobile|celular|responsive)\b/.test(p) || previewMode === 'mobile') {
    return 'Layout roto en mobile: cards no apiladas, hero demasiado grande, CTA no full-width.'
  }
  if (/\b(button|bot[oó]n|cta)\b/.test(p)) {
    return 'CTA con poco contraste o tamaño inconsistente.'
  }
  if (/\b(overflow|scroll|layout|cortado)\b/.test(p)) {
    return 'Contenido desbordado o secciones mal alineadas.'
  }
  if (image.width && image.height && image.width > image.height) {
    return 'Posible problema de layout en viewport estrecho.'
  }
  return 'Elementos visuales desalineados o espaciado inconsistente.'
}

export function analyzeUploadedImages(
  images: StudioChatImage[],
  prompt: string,
  buildContext: BuildContext,
  studioState: Pick<StudioState, 'previewMode' | 'previewErrors'>,
): ImageAnalysisResult[] {
  return images.map((image) => {
    const intent = classifyImageIntent(image, prompt)
    const confidence = intent === 'unknown' ? 0.4 : 0.82
    const visualStyle = extractVisualStyle(intent, prompt)
    const layout = extractLayoutStructure(intent, prompt)
    const detectedIssue =
      intent === 'bug-screenshot'
        ? detectBugFromScreenshot(image, studioState.previewMode, prompt)
        : undefined

    let summary = ''
    switch (intent) {
      case 'design-reference':
        summary = `Referencia de diseño ${visualStyle?.mood ?? 'modern'}: hero grande, cards ${visualStyle?.cardStyle}, acento ${visualStyle?.accentColors[0]}.`
        break
      case 'wireframe-sketch':
        summary = `Boceto/wireframe: ${layout?.sections.join(', ')}.`
        break
      case 'bug-screenshot':
        summary = `Screenshot de problema: ${detectedIssue ?? 'issue visual detectado'}.`
        break
      case 'existing-app-screenshot':
        summary = `App existente: estructura ${layout?.navigationStyle}, secciones ${layout?.sections.slice(0, 3).join(', ')}.`
        break
      case 'logo-brand':
        summary = `Asset de marca: colores ${visualStyle?.accentColors.join(', ')}.`
        break
      case 'competitor-reference':
        summary = `Referencia competitiva para ${buildContext.buildName}: adaptar patrón, no clonar.`
        break
      default:
        summary = `Imagen adjunta analizada para ${buildContext.buildName}.`
    }

    return {
      imageId: image.id,
      imageName: image.name,
      intent,
      confidence,
      summary,
      visualStyle,
      layout,
      detectedIssue,
    }
  })
}

export function generateDesignChangePlan(
  analyses: ImageAnalysisResult[],
  prompt: string,
  buildContext: BuildContext,
): import('../../types/buildAgent').DesignChangePlan {
  const p = normalize(prompt)
  const primary = analyses[0]
  const intent = primary?.intent ?? 'unknown'
  const style = primary?.visualStyle
  const layout = primary?.layout

  const understanding = primary
    ? `${primary.summary} ${p.includes('contenido') || p.includes('content') ? 'Mantendré tu contenido.' : ''}`.trim()
    : `Voy a aplicar cambios en ${buildContext.buildName} según tu pedido.`

  const changes: string[] = []
  const affectedAreas: import('../../types/buildAgent').AffectedArea[] = []
  const themePatch: import('../../types/buildAgent').DesignChangePlan['themePatch'] = {}
  const blockPatches: import('../../types/buildAgent').DesignChangePlan['blockPatches'] = []
  const mobileFixes: string[] = []

  if (style && (intent === 'design-reference' || intent === 'competitor-reference' || intent === 'existing-app-screenshot')) {
    changes.push('Actualizar tema visual (colores, fondo, cards, CTA)')
    changes.push('Mejorar hero y espaciado')
    if (layout?.components.includes('feature grid')) changes.push('Agregar o mejorar feature cards')
    affectedAreas.push('Theme', 'UI', 'Home page', 'Components')
    Object.assign(themePatch, {
      mood: style.mood,
      primaryColor: style.primaryColors[1] ?? style.primaryColors[0],
      accentColor: style.accentColors[0],
      backgroundStyle: style.backgroundStyle,
      borderRadius: style.borderRadius,
      cardStyle: style.cardStyle,
      buttonStyle: style.buttonStyle,
      typographyFeel: style.typographyFeel,
      layoutDensity: style.layoutDensity,
    })
    blockPatches.push({ action: 'update', blockType: 'hero', details: 'hero más fuerte con CTA premium' })
    if (!p.includes('solo estilo') && !p.includes('only style')) {
      blockPatches.push({ action: 'add', blockType: 'features', details: 'feature cards con glass style' })
    }
  }

  if (intent === 'wireframe-sketch') {
    changes.push('Crear layout desde boceto')
    changes.push(`Secciones: ${layout?.sections.join(', ')}`)
    affectedAreas.push('UI', 'Home page', 'Components')
    for (const section of layout?.sections ?? []) {
      if (section.includes('hero')) blockPatches.push({ action: 'add', blockType: 'hero', details: 'hero desde sketch' })
      if (section.includes('feature') || section.includes('content'))
        blockPatches.push({ action: 'add', blockType: 'features', details: 'bloques desde sketch' })
    }
  }

  if (intent === 'bug-screenshot') {
    changes.push(`Corregir: ${primary?.detectedIssue ?? 'problema visual'}`)
    mobileFixes.push('Apilar cards en mobile', 'Reducir hero en pantallas chicas', 'CTA full-width en mobile')
    affectedAreas.push('UI', 'Components')
    blockPatches.push({ action: 'fix', details: 'mobile layout fix' })
  }

  if (intent === 'logo-brand' && style) {
    changes.push('Aplicar colores de marca al tema')
    affectedAreas.push('Theme', 'UI')
    themePatch.accentColor = style.accentColors[0]
    themePatch.primaryColor = style.primaryColors[0]
  }

  if (/\b(dashboard|admin|panel)\b/.test(p)) {
    changes.push('Agregar dashboard / admin preview')
    affectedAreas.push('Admin', 'Modules')
    blockPatches.push({ action: 'add', blockType: 'admin', details: 'admin dashboard' })
  }

  const humanChanges = changes.map((c) => {
    if (c.includes('tema visual')) return 'Apliqué el estilo de la imagen de referencia'
    if (c.includes('boceto')) return 'Creé el layout desde tu boceto'
    if (c.includes('Corregir')) return 'Arreglé el problema que se ve en la captura'
    if (c.includes('marca')) return 'Apliqué los colores de tu marca'
    return c
  })

  return {
    understanding,
    changes,
    humanChanges,
    affectedAreas: [...new Set(affectedAreas)],
    affectedFiles: ['src/theme.json', 'src/pages/home.json'],
    themePatch: Object.keys(themePatch).length ? themePatch : undefined,
    blockPatches: blockPatches.length ? blockPatches : undefined,
    mobileFixes: mobileFixes.length ? mobileFixes : undefined,
  }
}
