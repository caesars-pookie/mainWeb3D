// Chat animation commands. Add a name here ONLY when the model's GLB really has a clip with that name
// (ModelViewer matches clips by lowercase letters and digits: the clip "Silly Walk" -> "sillywalk").
// The Worker's Gemini tool uses this same list, so a name with no clip means a promise nothing keeps.
export const ANIMATION_NAMES = ['sillywalk'] as const

export type AnimationName = (typeof ANIMATION_NAMES)[number]

export function isAnimationName(name: string): name is AnimationName {
  return (ANIMATION_NAMES as readonly string[]).includes(name)
}
