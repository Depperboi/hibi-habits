import type { ColorPalette, ThemeMode } from '../types/app'

export interface PaletteDefinition {
  id: ColorPalette
  name: string
  tagline: string
  lightThemeColor: string
  darkThemeColor: string
  swatches: readonly [string, string, string]
}

export const PALETTE_LIST: readonly PaletteDefinition[] = [
  {
    id: 'sage',
    name: 'Sage',
    tagline: 'Calm jade & warm amber',
    lightThemeColor: '#F6F8F6',
    darkThemeColor: '#0F1412',
    swatches: ['#1D6B58', '#CFE8DD', '#945623'],
  },
  {
    id: 'trans',
    name: 'Trans Flag',
    tagline: 'Sky blue, pink & crisp white',
    lightThemeColor: '#F8FAFD',
    darkThemeColor: '#0F1217',
    swatches: ['#5BCEFA', '#F5A9B8', '#FFFFFF'],
  },
  {
    id: 'sakura',
    name: 'Sakura',
    tagline: 'Cherry blossom & soft plum',
    lightThemeColor: '#FDF8FA',
    darkThemeColor: '#140E11',
    swatches: ['#B33E68', '#FBD9E4', '#914E86'],
  },
  {
    id: 'matcha',
    name: 'Matcha',
    tagline: 'Olive tea & golden honey',
    lightThemeColor: '#FAFAF5',
    darkThemeColor: '#11130E',
    swatches: ['#527230', '#DCECC4', '#C98A2E'],
  },
  {
    id: 'midnight',
    name: 'Midnight',
    tagline: 'Ocean indigo & cool mist',
    lightThemeColor: '#F6F8FD',
    darkThemeColor: '#0D1118',
    swatches: ['#2B5CB2', '#D5E4FF', '#7854A6'],
  },
  {
    id: 'sunset',
    name: 'Sunset',
    tagline: 'Terracotta coral & warm gold',
    lightThemeColor: '#FDF8F5',
    darkThemeColor: '#16100E',
    swatches: ['#B04C2E', '#FFDBCE', '#C98424'],
  },
] as const

const PALETTE_MAP: Record<ColorPalette, PaletteDefinition> = {
  sage: PALETTE_LIST[0],
  trans: PALETTE_LIST[1],
  sakura: PALETTE_LIST[2],
  matcha: PALETTE_LIST[3],
  midnight: PALETTE_LIST[4],
  sunset: PALETTE_LIST[5],
}

export function isValidPalette(value: unknown): value is ColorPalette {
  return (
    value === 'sage' ||
    value === 'trans' ||
    value === 'sakura' ||
    value === 'matcha' ||
    value === 'midnight' ||
    value === 'sunset'
  )
}

export function getPaletteDefinition(palette: ColorPalette): PaletteDefinition {
  return PALETTE_MAP[palette]
}

export function getThemeColorHex(palette: ColorPalette, theme: ThemeMode): string {
  const def = PALETTE_MAP[palette]
  return theme === 'dark' ? def.darkThemeColor : def.lightThemeColor
}
