import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { useApiResource } from '../../hooks/useApiResource'
import { useScenarioSelects } from '../../hooks/useScenarioFilters'
import { btnSecondary } from '../../lib/buttonStyles'
import {
  matchesScenarioFilters,
  NO_FACETS,
  type ScenarioFilterValues,
  type ScenarioSource,
  type ScenarioSummary,
} from '../../lib/scenarios'
import { Modal } from '../common/Modal'
import { AvailableLanguages } from './AvailableLanguages'
import { LibraryFilterBar } from './LibraryFilters'
import { LibraryItemText } from './LibraryItemText'
import { ScenarioViewDialog } from './ScenarioDialogs'
import {
  ScenarioAudience,
  ScenarioDuration,
  ScenarioFormatMarks,
  ScenarioThemeTags,
} from './ScenarioFacetMarks'

const mutedClass = 'text-sm text-paper-ink/70 dark:text-fg-muted'

const NO_FILTERS: ScenarioFilterValues = {
  q: '',
  theme: '',
  capability: '',
  level: '',
  framework: '',
  format: '',
}

/** New exercise -> "Choose from the library": TTX-Zone's exercise templates
 * and the organization's (enabled ones), to start a new exercise from
 * instead of from scratch -- with the Library's own filters and facts per
 * template, and its sheet one click away, so the choice is made here.
 * Picking one hands it to `ScenarioApplyDialog`, which checks it and
 * creates the exercise. */
export function TemplatePickerDialog({
  organizationId,
  onPick,
  onClose,
}: {
  organizationId: string
  onPick: (template: ScenarioSource) => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const [values, setValues] = useState(NO_FILTERS)
  const [viewing, setViewing] = useState<{ url: string; source: ScenarioSource } | null>(null)
  const system = useApiResource<{ items: ScenarioSummary[] }>('/scenario-catalog')
  const organization = useApiResource<{ items: ScenarioSummary[] }>(
    `/organizations/${organizationId}/scenarios`,
  )

  const keep = (item: ScenarioSummary) => matchesScenarioFilters(item, values)
  // A disabled template can't be copied again.
  const enabled = (organization.data?.items ?? []).filter((item) => !item.disabled_at)
  const selects = useScenarioSelects([...(system.data?.items ?? []), ...enabled], values)
  const groups = [
    {
      key: 'system' as const,
      title: t('templates.picker.groupSystem'),
      loading: system.loading,
      items: (system.data?.items ?? []).filter(keep),
    },
    {
      key: 'organization' as const,
      title: t('templates.picker.groupOrganization'),
      loading: organization.loading,
      items: enabled.filter(keep),
    },
  ]
  const loading = groups.some((group) => group.loading)
  const nothing = !loading && groups.every((group) => group.items.length === 0)

  return (
    <Modal titleId="template-picker-title" onClose={onClose} size="xl" align="top">
      <div className="space-y-4">
        <div className="space-y-1">
          <h2
            id="template-picker-title"
            className="text-balance text-lg font-semibold tracking-tight"
          >
            {t('templates.picker.title')}
          </h2>
          <p className={mutedClass}>{t('templates.picker.intro')}</p>
        </div>
        {/* One scroller for the filters and the list: on a phone the filters
            stack and scroll away with it, or they would leave it no room;
            from `sm` up they stay in sight. */}
        <div className="max-h-[65vh] space-y-4 overflow-y-auto">
          <div className="rounded-sm border border-panel-line bg-paper-surface-raised sm:sticky sm:top-0 sm:z-10 dark:bg-surface-raised [&>div]:border-b-0">
            <LibraryFilterBar
              legend={t('templates.scenarios.filters.label')}
              searchLabel={t('templates.picker.search')}
              searchPlaceholder={t('templates.scenarios.filters.searchPlaceholder')}
              selects={selects}
              values={values}
              onChange={(key, value) => setValues((current) => ({ ...current, [key]: value }))}
            />
          </div>
          {loading && (
            <p className={mutedClass} role="status">
              {t('templates.scenarios.loading')}
            </p>
          )}
          {nothing && <p className={mutedClass}>{t('templates.picker.empty')}</p>}
          {groups.map(
            (group) =>
              group.items.length > 0 && (
                <section key={group.key} aria-labelledby={`template-picker-${group.key}`}>
                  <h3
                    id={`template-picker-${group.key}`}
                    className="mb-2 text-xs font-semibold tracking-wide text-paper-ink/70 uppercase dark:text-fg-muted"
                  >
                    {group.title}
                  </h3>
                  <ul className="divide-y divide-panel-line rounded-sm border border-panel-line">
                    {group.items.map((item) => {
                      const facets = item.facets ?? NO_FACETS
                      const source: ScenarioSource = {
                        source: group.key,
                        id: item.id,
                        name: item.name,
                        languages: item.languages,
                      }
                      return (
                        <li
                          key={item.id}
                          className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-start sm:gap-4"
                        >
                          <div className="min-w-0 flex-1">
                            <LibraryItemText title={item.name} description={item.description} />
                            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-paper-ink/60 dark:text-fg-muted">
                              {item.facets ? (
                                <>
                                  <span className="tabular-nums">
                                    <ScenarioDuration facets={facets} />
                                  </span>
                                  <span>
                                    <ScenarioAudience facets={facets} />
                                  </span>
                                  <ScenarioThemeTags facets={facets} />
                                  <ScenarioFormatMarks facets={facets} />
                                </>
                              ) : (
                                <span>
                                  {t('templates.picker.summary', {
                                    objectives: item.counts.objectives,
                                    phases: item.counts.phases,
                                    injects: item.counts.injects,
                                  })}
                                </span>
                              )}
                              <AvailableLanguages languages={item.languages} />
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setViewing({
                                  url:
                                    group.key === 'system'
                                      ? `/scenario-catalog/${item.id}`
                                      : `/organizations/${organizationId}/scenarios/${item.id}`,
                                  source,
                                })
                              }
                              aria-label={t('templates.scenarios.viewLabel', { name: item.name })}
                              className={btnSecondary}
                            >
                              {t('templates.picker.view')}
                            </button>
                            <button
                              type="button"
                              onClick={() => onPick(source)}
                              aria-label={t('templates.picker.useLabel', { name: item.name })}
                              className={btnSecondary}
                            >
                              {t('templates.picker.use')}
                            </button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              ),
          )}
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={onClose} className={btnSecondary}>
            {t('templates.scenarios.close')}
          </button>
        </div>
      </div>
      {viewing && (
        <ScenarioViewDialog
          url={viewing.url}
          onClose={() => setViewing(null)}
          onUse={() => {
            const { source } = viewing
            setViewing(null)
            onPick(source)
          }}
        />
      )}
    </Modal>
  )
}
