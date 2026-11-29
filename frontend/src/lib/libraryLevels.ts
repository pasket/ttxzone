/** The three levels of every library (simulated actors, injects,
 * tags): TTX-Zone's read-only catalog, the organization's own, and the
 * exercise in context. */
export type LibraryLevel = 'system' | 'organization' | 'exercise'

/** The levels a library page offers: the exercise only with one in
 * context (Creator), never in Admin. */
export function libraryLevels(withExercise: boolean): LibraryLevel[] {
  return withExercise ? ['system', 'organization', 'exercise'] : ['system', 'organization']
}

/** What a library page lets its reader do. The organization's library is
 * managed only by its Program Managers, in Admin: they create, edit,
 * delete and duplicate into it. Exercise Planners, in Creator, only use
 * it -- TTX-Zone and organization items are copied to the exercise in
 * context, never to the organization (nor an exercise into itself). */
export type LibraryPermissions = {
  /** New / Edit / Delete / Re-enable on the organization level. */
  manageOrganization: boolean
  /** Duplicate -> to my organization. */
  toOrganization: boolean
  /** Duplicate -> to this exercise (still needs an exercise in context). */
  toExercise: boolean
  /** Save an exercise's actor to the organization's library: in Creator,
   * for an Exercise Planner who is also a Program Manager of the
   * organization (the one way an exercise item goes back to it). */
  saveToOrganization: boolean
}

export function libraryPermissions(
  withExercise: boolean,
  programManager = false,
): LibraryPermissions {
  return withExercise
    ? {
        manageOrganization: false,
        toOrganization: false,
        toExercise: true,
        saveToOrganization: programManager,
      }
    : {
        manageOrganization: true,
        toOrganization: true,
        toExercise: false,
        saveToOrganization: false,
      }
}

/** What the Library holds, in tab order: exercise templates first (whole
 * exercises, the most complete thing to reuse), then the pieces an
 * exercise is built from, tags last (they label the rest). The first kind
 * is the Library's own page (`library`); every kind also has its path
 * under `library/`.
 * `scenarios` is shown as "Exercise templates": in the UI "scenario" is
 * only the exercise's story. The kind, its URL, the API and the `.ttx.md`
 * format keep the old name. */
export type LibraryKind = 'actors' | 'threats' | 'injects' | 'tags' | 'scenarios'
export const LIBRARY_KINDS: LibraryKind[] = ['scenarios', 'injects', 'actors', 'threats', 'tags']

/** The kind the Library opens on. */
export const LIBRARY_HOME_KIND = LIBRARY_KINDS[0]

/** The Library's sub-pages, each a route of its own under `library/` (the
 * home kind's too, so an older link to it keeps working). Derived, so a
 * new kind gets its route. */
export const LIBRARY_SUB_KINDS = LIBRARY_KINDS

/** A library table's empty or status row. */
export const libraryEmptyClass =
  'px-5 py-8 text-center text-sm text-paper-ink/70 dark:text-fg-muted'
