import { useTranslation } from 'react-i18next'

import type { LibrarySelectFilter } from '../components/templates/LibraryFilters'
import { frameworkLabel } from '../lib/needsForm'
import {
  matchesScenarioFilters,
  SCENARIO_FILTER_KEYS,
  scenarioFilterChoices,
  type ScenarioFilterKey,
  type ScenarioFilterValues,
  type ScenarioSummary,
} from '../lib/scenarios'
import type { RegulatoryCatalog } from '../lib/types'
import { useApiResource } from './useApiResource'
import { useLibraryFilters } from './useLibraryFilters'

/** The selects a list of exercise templates filters by -- what carries
 * over to another organization: what it is about, the capability it
 * exercises, who it is for, the framework it gives evidence for and the
 * session formats it uses. One is offered only when the templates listed
 * give it more than one value to pick, or while it is in use. */
export function useScenarioSelects(
  items: ScenarioSummary[],
  values: Partial<ScenarioFilterValues>,
): LibrarySelectFilter[] {
  const { t, i18n } = useTranslation()
  const choices = scenarioFilterChoices(items)
  const regulations = useApiResource<RegulatoryCatalog>(
    choices.frameworks.length ? '/regulatory-requirements' : null,
  ).data
  const spanish = i18n.language.startsWith('es')

  const all: LibrarySelectFilter[] = [
    {
      key: 'theme',
      label: t('templates.scenarios.filters.theme'),
      allLabel: t('templates.scenarios.filters.allThemes'),
      options: choices.themes
        .map((theme) => ({ value: theme.id, label: theme.name }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    },
    {
      key: 'capability',
      label: t('templates.scenarios.filters.capability'),
      allLabel: t('templates.scenarios.filters.allCapabilities'),
      options: choices.capabilities
        .map((capability) => ({
          value: capability,
          label: t(`creator.needs.capabilities.${capability}`),
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    },
    {
      key: 'level',
      label: t('templates.scenarios.filters.level'),
      allLabel: t('templates.scenarios.filters.allLevels'),
      options: choices.levels.map((level) => ({
        value: level,
        label: t(`creator.needs.levels.${level}`),
      })),
    },
    {
      key: 'framework',
      label: t('templates.scenarios.filters.framework'),
      allLabel: t('templates.scenarios.filters.allFrameworks'),
      options: choices.frameworks.map((framework) => ({
        value: framework,
        label: frameworkLabel(regulations, framework, spanish),
      })),
    },
    {
      key: 'format',
      label: t('templates.scenarios.filters.format'),
      allLabel: t('templates.scenarios.filters.allFormats'),
      options: choices.formats.map((format) => ({
        value: format,
        label: t(`templates.scenarios.formatOptions.${format}`),
      })),
    },
  ]
  return all.filter(
    (select) => select.options.length > 1 || values[select.key as ScenarioFilterKey],
  )
}

/** A library page's filters of exercise templates, kept in the URL. */
export function useScenarioFilters(items: ScenarioSummary[]) {
  const filter = useLibraryFilters(SCENARIO_FILTER_KEYS)
  const selects = useScenarioSelects(items, filter.values)
  return {
    ...filter,
    selects,
    keep: (item: ScenarioSummary) => matchesScenarioFilters(item, filter.values),
  }
}
