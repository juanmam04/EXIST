import type { Build } from '../../../types/build'
import { ReadinessMetric, WorkspaceField } from '../WorkspaceUI'
import { BuildStageBadge } from '../BuildStageBadge'
import { stageRecommendations } from '../../../lib/buildStages'
import { useTranslation } from 'react-i18next'

export function BuildOverviewTab({ build }: { build: Build }) {
  const { t } = useTranslation()
  const { workspace, executionSystem } = build

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <ReadinessMetric label={t('workspace.overview.buildReadiness')} value={workspace.buildReadiness} />
        <ReadinessMetric label={t('workspace.overview.launchReadiness')} value={workspace.launchReadiness} />
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <WorkspaceField label={t('workspace.overview.stage')}>
          <BuildStageBadge stage={workspace.stage} size="md" />
        </WorkspaceField>
        <WorkspaceField label={t('workspace.overview.recentDecision')}>{workspace.recentDecision}</WorkspaceField>
        <WorkspaceField label={t('workspace.overview.currentObjective')}>{workspace.currentObjective}</WorkspaceField>
        <WorkspaceField label={t('workspace.overview.nextAction')}>{workspace.nextAction}</WorkspaceField>
      </div>

      <WorkspaceField label={t('workspace.overview.stageFocus')}>
        <div className="flex flex-wrap gap-2">
          {stageRecommendations(workspace.stage).map((r) => (
            <span
              key={r}
              className="rounded-full border border-exist-border bg-black/20 px-2.5 py-1 text-xs text-exist-muted"
            >
              {r}
            </span>
          ))}
        </div>
      </WorkspaceField>

      {workspace.blockers.length > 0 && (
        <WorkspaceField label={t('workspace.overview.blockers')}>
          <ul className="space-y-1">
            {workspace.blockers.map((b) => (
              <li key={b} className="flex gap-2 text-sm text-zinc-400">
                <span className="text-exist-secondary">·</span>
                {b}
              </li>
            ))}
          </ul>
        </WorkspaceField>
      )}

      <div className="border-t border-exist-border pt-6">
        <WorkspaceField label={t('workspace.overview.whatYoureBuilding')}>
          {executionSystem.whatYoureBuilding}
        </WorkspaceField>
      </div>
    </div>
  )
}
