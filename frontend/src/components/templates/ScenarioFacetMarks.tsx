import { useTranslation } from 'react-i18next'

import { isBasicScenario, scenarioFormats, themeTags } from '../../lib/scenarios'
import type { ScenarioFacets } from '../../lib/scenarios'
import { TagChip } from '../common/TagChip'

const markClass =
  'inline-block rounded-xs border border-panel-line px-1.5 py-0.5 text-xs whitespace-nowrap text-paper-ink/80 dark:text-fg-muted'
const noneClass = 'text-sm text-paper-ink/60 dark:text-fg-faint'

/** The session formats an exercise template uses beyond plain injects --
 * polls, rooms, impact meters, contingent injects, discussions -- each
 * with how many; "Basic" when it has no polls, rooms or meters. Text
 * marks, monochrome: colour says state, and these say what is inside. */
export function ScenarioFormatMarks({ facets }: { facets: ScenarioFacets }) {
  const { t } = useTranslation()
  const formats = scenarioFormats(facets)
  return (
    <span className="flex flex-wrap gap-1">
      {isBasicScenario(facets) && (
        <span className={markClass}>{t('templates.scenarios.formats.basic')}</span>
      )}
      {formats.map((format) => (
        <span key={format} className={markClass}>
          {t(`templates.scenarios.formats.${format}`, { count: facets[format] })}
        </span>
      ))}
    </span>
  )
}

/** What an exercise template is about: its threat tags. */
export function ScenarioThemeTags({ facets }: { facets: ScenarioFacets }) {
  const tags = themeTags(facets)
  if (tags.length === 0)
    return (
      <span className={noneClass} aria-hidden="true">
        —
      </span>
    )
  return (
    <span className="flex flex-wrap gap-1">
      {tags.map((tag) => (
        <TagChip
          key={tag.id ?? tag.name}
          name={tag.name}
          color={tag.color}
          customHex={tag.custom_hex}
        />
      ))}
    </span>
  )
}

/** Who an exercise template is written for: its levels, in words. */
export function ScenarioAudience({ facets }: { facets: ScenarioFacets }) {
  const { t } = useTranslation()
  if (facets.levels.length === 0)
    return (
      <span className={noneClass} aria-hidden="true">
        —
      </span>
    )
  // A no-break space before each separator: when a narrow column breaks
  // the line, the dot stays with its level, never on a line of its own.
  return <>{facets.levels.map((level) => t(`creator.needs.levels.${level}`)).join('\u00a0· ')}</>
}

/** How long the session runs. */
export function ScenarioDuration({ facets }: { facets: ScenarioFacets }) {
  const { t } = useTranslation()
  if (facets.duration_minutes === null)
    return (
      <span className={noneClass} aria-hidden="true">
        —
      </span>
    )
  return <>{t('templates.scenarios.minutes', { count: facets.duration_minutes })}</>
}
