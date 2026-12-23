// 同じ版でも別 PR や push の結果は使わない。PR 情報の欠落時に過去の成功へ戻らない。
function runsFor({ get, repo, number, head }) {
  const runs = get(`repos/${repo}/actions/runs?head_sha=${head}&per_page=100`)
  return (name, event = 'pull_request') =>
    runs
      .filter(
        (run) =>
          run.path === `.github/workflows/${name}.yml` &&
          run.event === event &&
          run.head_sha === head &&
          (!run.pull_requests?.length ||
            run.pull_requests.some((pr) => !pr.number || pr.number === number)),
      )
      .sort((a, b) => b.run_number - a.run_number || b.id - a.id)
}

const succeeded = (item) => item.status === 'completed' && item.conclusion === 'success'
const active = (run) => run.status !== 'completed'

// pull_requests の先頭と基点は後で変わる。PR 番号だけを使い、版は実行とジョブで照合する。
function runJob({ get, repo, head, number }, run, name) {
  if (
    !run ||
    active(run) ||
    !Number.isSafeInteger(run.run_attempt) ||
    run.head_repository?.full_name !== repo ||
    !run.pull_requests?.some((pr) => pr.number === number)
  )
    return null
  const jobs = get(`repos/${repo}/actions/runs/${run.id}/jobs?per_page=100`)
  return jobs.find(
    (job) =>
      job.name === name &&
      job.run_id === run.id &&
      job.run_attempt === run.run_attempt &&
      job.head_sha === head,
  )
}

// 実行全体が成功でも、シークレット不足などで手順が省略されることがある。
function passedSteps(run, job) {
  if (!job || !succeeded(run) || !succeeded(job)) return []
  return job?.steps?.filter(succeeded).map((step) => step.name) ?? []
}

export function inspectRuns(options) {
  const { base, head, needTest, needPreview } = options
  const runs = runsFor(options)
  const reasons = []
  if (needTest) {
    // 基点はテストで実際に確認したマージコミットの親の記録で確かめる。
    const run = runs('check')[0]
    const steps = passedSteps(run, runJob(options, run, 'check'))
    if (!base || !steps.includes('確認') || !steps.includes(`確認した組 ${base} ${head}`)) {
      reasons.push('現版と最新の基点を組み合わせたテストの成功を確認できません。')
    }
  }
  if (needPreview) {
    const run = runs('preview')[0]
    const job = runJob(options, run, 'preview')
    const steps = passedSteps(run, job)
    // 本番とデータを共有する場合の見送り。鍵の不足による省略とは区別する。
    const excluded =
      options.allowPreviewSkip &&
      steps.includes('PR 全体で移行と公開設定の変更を確認') &&
      job.steps.some((s) => s.name === 'シークレットがあるか' && s.conclusion === 'skipped')
    if (!excluded && !steps.includes('確認用の版を上げる')) {
      reasons.push('現版の仮公開のアップロード成功を確認できません。')
    }
  }
  if (runs('ai-review').some(active) || runs('ai-fix', 'pull_request_review').some(active)) {
    reasons.push('現版の AI レビューまたは自動修正が進行中です。')
  }
  return reasons
}

// 旧ワークフローの履歴専用。失敗や新方式の実行で、先に届いた必須指摘を消さない。
// テスト・仮公開の成否は上の passedSteps で、必ず実行とジョブの両方を照合する。
export function claudeEvidence(options) {
  const reviews = runsFor(options)('ai-review')
  if (reviews.some(active)) return 'pending'
  let result = 'missing'
  for (const run of reviews) {
    const job = runJob(options, run, 'Claude のレビュー')
    if (job && active(job)) return 'pending'
    if (job?.conclusion === 'skipped') continue
    if (job && succeeded(job)) {
      const steps = job.steps?.filter(succeeded).map((s) => s.name) ?? []
      if (steps.includes('Claude の完了を確認（必須あり）')) return 'findings'
      if (succeeded(run) && steps.includes('Claude の完了を確認（必須なし）')) return 'clean'
    }
    result = 'invalid'
  }
  return result
}
