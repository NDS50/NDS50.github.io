import type { Palette } from './dotfield'

/** Ground shades are lighter than figure shades, so a figure also reads without colour vision. */
export const GROUND = ['#a8bd5c', '#c3ce84', '#8eae78', '#d6d896', '#9bbd98']
export const FIGURE = ['#c5371f', '#d9512a', '#b52d3c', '#dd6331']
export const PLATE: Palette = [GROUND, FIGURE]
