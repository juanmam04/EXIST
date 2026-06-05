export function isSpanishText(text: string): boolean {
  return /[áéíóúñ¿¡]|(\b(quiero|una|app|para|que|gente|con|en|de|la|el|los|las|hacer|crear|gastos|usuarios)\b)/i.test(
    text,
  )
}
