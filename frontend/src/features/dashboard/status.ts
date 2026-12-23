import type { ProcessingStatus } from '../../schemas/enums'

export type StatusGroup = 'processing' | 'completed' | 'failed'

export function statusGroup(status: ProcessingStatus): StatusGroup {
  return status === 'completed' || status === 'failed' ? status : 'processing'
}

export const statusGroupLabels: Record<StatusGroup, string> = {
  processing: 'Processing',
  completed: 'Processed',
  failed: 'Failed',
}
