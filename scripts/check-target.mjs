// Verify random Preview URLs against this checkout's authenticated Vercel
// project. Never send a test password or demo actions to an arbitrary host.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'

export function checkTarget(origin) {
  if (origin === 'http://127.0.0.1:3036') return 'local'
  if (origin === 'https://pawpick-demo-creatixpy.vercel.app') return 'stable'
  if (origin === 'https://pawpick.qzz.io') return 'production'
  assert(/^https:\/\/pawpick-[a-z0-9-]+\.vercel\.app$/.test(origin), 'Unexpected test origin')
  const link = JSON.parse(readFileSync('.vercel/project.json', 'utf8'))
  assert(link.projectName === 'pawpick' && link.projectId && link.orgId)
  const host = new URL(origin).hostname
  const api = spawnSync(
    'vercel',
    ['api', '/v13/deployments/' + host + '?teamId=' + encodeURIComponent(link.orgId), '--raw'],
    { encoding: 'utf8', timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
  )
  assert(api.status === 0, 'Cannot validate this deployment with the Vercel CLI')
  const deploy = JSON.parse(api.stdout)
  assert(
    deploy.name === 'pawpick' &&
      deploy.projectId === link.projectId &&
      deploy.url === host &&
      deploy.readyState === 'READY' &&
      deploy.target == null,
    'Use an immutable, ready PawPick Preview',
  )
  return 'temporary'
}
