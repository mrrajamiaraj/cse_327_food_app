export type ReportAction = 'dismiss' | 'warn' | 'suspend' | 'ban'

/**
 * The status a report gets once an admin has dealt with it. Five reports in a week suspend an
 * account, and the database leaves dismissed ones out of that count, so the two must not be mixed up.
 */
export function settledStatus(action: ReportAction): 'dismissed' | 'actioned' {
  return action === 'dismiss' ? 'dismissed' : 'actioned'
}
