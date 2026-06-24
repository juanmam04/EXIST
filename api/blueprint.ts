import type { VercelRequest, VercelResponse } from '@vercel/node'
import { generateBlueprint } from '../server/blueprint.js'
import {
  BlueprintValidationError,
  validateBlueprintInput,
} from '../server/blueprintValidate.js'
import { handleApiError, methodNotAllowed, readJsonBody } from './_lib.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    methodNotAllowed(res, 'POST')
    return
  }

  try {
    const input = validateBlueprintInput(readJsonBody(req))
    const blueprint = await generateBlueprint(input)
    res.status(200).json(blueprint)
  } catch (error) {
    if (error instanceof BlueprintValidationError) {
      res.status(400).json({ error: error.message })
      return
    }
    handleApiError(res, error, 'Blueprint')
  }
}
