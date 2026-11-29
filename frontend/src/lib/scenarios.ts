import type { TagColor } from './tagColors'
import type { ActorOrigin, Capability, ContentLanguage, ExerciseLevel } from './types'

/** Scenarios, shown as "exercise templates": whole exercises packaged for
 * reuse (Library -> Exercise templates).
 * The server checks a scenario before anything is written (`dry_run`) and
 * answers with a `ScenarioCheck`; copying one onto an exercise overwrites
 * its content. Files are `.ttx.md` (Markdown with a versioned data block). */

export const SCENARIO_FILE_ACCEPT = '.md,.ttx.md,text/markdown'

export interface ScenarioCounts {
  needs: number
  objectives: number
  phases: number
  injects: number
  actors: number
  threat_actors: number
  tags: number
  images: number
  files: number
}

export const SCENARIO_COUNT_KEYS: (keyof ScenarioCounts)[] = [
  'needs',
  'objectives',
  'phases',
  'injects',
  'actors',
  'threat_actors',
  'tags',
  'images',
  'files',
]

/** A tag the scenario carries; `id` and `group` only for a TTX-Zone tag. */
export interface ScenarioFacetTag {
  id: string | null
  group: string | null
  name: string
  color: TagColor
  custom_hex: string | null
}

/** What tells one scenario from another in a list: how long it runs, who
 * it is for, what it exercises and the session formats it uses. */
export interface ScenarioFacets {
  duration_minutes: number | null
  levels: ExerciseLevel[]
  capabilities: Capability[]
  regulatory_frameworks: string[]
  tags: ScenarioFacetTag[]
  polls: number
  discussions: number
  contingent: number
  rooms: number
  meters: number
  placeholders: number
}

export const NO_FACETS: ScenarioFacets = {
  duration_minutes: null,
  levels: [],
  capabilities: [],
  regulatory_frameworks: [],
  tags: [],
  polls: 0,
  discussions: 0,
  contingent: 0,
  rooms: 0,
  meters: 0,
  placeholders: 0,
}

/** The session formats a scenario can use beyond plain injects, in the
 * order a list shows them. */
export const SCENARIO_FORMATS = ['polls', 'rooms', 'meters', 'contingent', 'discussions'] as const
export type ScenarioFormat = (typeof SCENARIO_FORMATS)[number]

/** The formats a scenario uses. */
export function scenarioFormats(facets: ScenarioFacets): ScenarioFormat[] {
  return SCENARIO_FORMATS.filter((format) => facets[format] > 0)
}

/** A plain scenario: no polls, rooms or meters -- the quickest to adapt,
 * and where to start. */
export function isBasicScenario(facets: ScenarioFacets): boolean {
  return facets.polls === 0 && facets.rooms === 0 && facets.meters === 0
}

/** What the scenario is about: its TTX-Zone threat tags (a scenario's
 * setting -- a hospital, a plant -- is context, never a tag). */
export function themeTags(facets: ScenarioFacets): ScenarioFacetTag[] {
  return facets.tags.filter((tag) => tag.group === 'threat')
}

/** The filters of a list of scenarios, each a key in the URL. */
export const SCENARIO_FILTER_KEYS = ['theme', 'capability', 'level', 'framework', 'format'] as const
export type ScenarioFilterKey = (typeof SCENARIO_FILTER_KEYS)[number]
export type ScenarioFilterValues = Record<'q' | ScenarioFilterKey, string>

/** The values worth offering for the scenarios listed: only what at least
 * one of them has, so no option leads to an empty list on its own. */
export function scenarioFilterChoices(items: ScenarioSummary[]) {
  const themes = new Map<string, string>()
  const capabilities = new Set<Capability>()
  const levels = new Set<ExerciseLevel>()
  const frameworks = new Set<string>()
  const formats = new Set<ScenarioFormat | 'basic'>()
  for (const item of items) {
    const facets = item.facets ?? NO_FACETS
    for (const tag of themeTags(facets)) if (tag.id) themes.set(tag.id, tag.name)
    facets.capabilities.forEach((capability) => capabilities.add(capability))
    facets.levels.forEach((level) => levels.add(level))
    facets.regulatory_frameworks.forEach((framework) => frameworks.add(framework))
    if (isBasicScenario(facets)) formats.add('basic')
    scenarioFormats(facets).forEach((format) => formats.add(format))
  }
  return {
    themes: [...themes].map(([id, name]) => ({ id, name })),
    capabilities: [...capabilities],
    levels: (['strategic', 'tactical', 'operational'] as const).filter((l) => levels.has(l)),
    frameworks: [...frameworks].sort(),
    formats: (['basic', ...SCENARIO_FORMATS] as const).filter((format) => formats.has(format)),
  }
}

/** Whether a scenario passes the filters. The search reads its name,
 * description and tags. */
export function matchesScenarioFilters(
  item: ScenarioSummary,
  values: ScenarioFilterValues,
): boolean {
  const facets = item.facets ?? NO_FACETS
  const query = values.q.trim().toLowerCase()
  if (
    query &&
    ![item.name, item.description ?? '', ...facets.tags.map((tag) => tag.name)].some((text) =>
      text.toLowerCase().includes(query),
    )
  )
    return false
  if (values.theme && !facets.tags.some((tag) => tag.id === values.theme)) return false
  if (values.capability && !facets.capabilities.includes(values.capability as Capability))
    return false
  if (values.level && !facets.levels.includes(values.level as ExerciseLevel)) return false
  if (values.framework && !facets.regulatory_frameworks.includes(values.framework)) return false
  if (values.format === 'basic') return isBasicScenario(facets)
  if (values.format && !(facets[values.format as ScenarioFormat] > 0)) return false
  return true
}

export interface ScenarioIssue {
  /** Where in the document, e.g. `msel.injects[3].phase_code`. */
  path: string
  code: string
  message: string
}

/** One place a {placeholder} appears, with the text around it. */
export interface ScenarioVariableUse {
  /** Where in the document, e.g. `msel.injects[3].content`. */
  path: string
  /** The coded row it belongs to (an inject, a phase…), if any. */
  code?: string | null
  title?: string | null
  excerpt: string
}

export interface ScenarioVariable {
  name: string
  count: number
  /** What the template says it stands for, and a value that fits. */
  description?: string
  suggested?: string
  /** Its first uses (`count` has them all). */
  uses?: ScenarioVariableUse[]
}

/** The {placeholders} an exercise's texts still carry. */
export interface TtxPlaceholders {
  variables: ScenarioVariable[]
  /** Filling them sends an approved needs analysis / a ready MSEL back to draft. */
  reopens_needs: boolean
  reopens_msel: boolean
}

export interface ScenarioCheck {
  ok: boolean
  errors: ScenarioIssue[]
  warnings: ScenarioIssue[]
  name: string | null
  language: string | null
  format_version: number | null
  counts: ScenarioCounts | null
  /** What the exercise holds today and an apply would replace. */
  replaces: ScenarioCounts | null
  /** The {placeholders} the scenario uses (before any value is filled in). */
  variables: ScenarioVariable[]
  /** The exercise made from the scenario, once it exists. */
  ttx_id?: string | null
}

/** What an exercise holds today; a played one can't be replaced. */
export interface ExerciseScenario extends ScenarioCounts {
  played: boolean
}

export interface ScenarioSummary {
  id: string
  name: string
  description: string | null
  /** The language of this text (a TTX-Zone scenario's follows the reader). */
  language: string
  /** The languages the scenario exists in, whoever reads it. */
  languages: ContentLanguage[]
  format_version: number
  attack_version: string | null
  counts: ScenarioCounts
  /** Missing only in an answer from an older server. */
  facets?: ScenarioFacets
  origin: ActorOrigin | null
  origin_id: string | null
  origin_name: string | null
  disabled_at: string | null
  usage_count: number
  created_at: string | null
  updated_at: string | null
}

/** The parts of a scenario document the preview shows. */
export interface ScenarioDocument {
  language: string
  exercise: { name: string; description: string | null }
  needs: { objectives: { code: string; title: string; statement: string }[] }
  msel: {
    title: string
    summary: string
    time_compression?: number
    phases: { code: string; name: string; situation_update: string }[]
    injects: {
      code: string
      title: string
      phase_code: string | null
      kind: 'mandatory' | 'contingent'
      format?: 'inject' | 'discussion' | 'poll'
      room_codes?: string[]
      offset_minutes: number | null
    }[]
    threat_actors?: { code: string; name: string }[]
  } | null
  cast: { code: string; name: string }[]
  rooms?: { code: string; name: string }[]
  placeholders?: { name: string; description: string }[]
}

export interface ScenarioRead extends ScenarioSummary {
  document: ScenarioDocument
}

/** Where "to this exercise" takes a scenario from. */
export type ScenarioSource = {
  source: 'system' | 'organization'
  id: string
  name: string
  languages: ContentLanguage[]
}
