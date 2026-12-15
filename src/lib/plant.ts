/** Irrigation decision from PlantSense (src/App.jsx: SPECIES, decide). */
export const SPECIES = {
  pothos: { name: 'Pothos', threshold: 30 },
  cactus: { name: 'Cactus', threshold: 15 },
  peacelily: { name: 'Peace lily', threshold: 45 },
  spider: { name: 'Spider plant', threshold: 35 },
  monstera: { name: 'Monstera', threshold: 40 },
  rosemary: { name: 'Rosemary', threshold: 22 },
} as const
export type SpeciesKey = keyof typeof SPECIES

export type Action = 'WATER' | 'SKIP' | 'HOLD'

export function decide(moisture: number, rain: number, threshold: number): { act: Action; why: string } {
  if (moisture < threshold && rain < 35)
    return { act: 'WATER', why: `Soil is below ${threshold}% and a ${rain}% chance of rain is too low to wait for.` }
  if (rain > 55) return { act: 'SKIP', why: `Rain is likely (${rain}%), so it can do the watering.` }
  if (moisture < threshold)
    return { act: 'WATER', why: `Soil is below ${threshold}% and the rain is too uncertain to wait for.` }
  if (moisture > 70) return { act: 'SKIP', why: `Soil is already at ${moisture}%.` }
  return { act: 'HOLD', why: `Soil is at ${moisture}%, above the ${threshold}% limit. Check again soon.` }
}
