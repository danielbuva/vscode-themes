import assert from 'node:assert/strict'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const gallery = 'https://marketplace.visualstudio.com/_apis/public/gallery'
const apiVersion = '7.2-preview.1'
const snapshotFile = new URL('../docs/marketplace.json', import.meta.url)
const reportFile = new URL('../docs/IMPACT.md', import.meta.url)

async function request(url, options) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(20000) })
  if (!response.ok) throw new Error(`${response.status} from ${url}`)
  return response
}

// Query the full history. Gallery sorts stable universal versions by version,
// even when an older patch was published on a later date (as happened to nya).
export async function getMarketplaceExtension(id) {
  const response = await request(`${gallery}/extensionquery`, {
    method: 'POST',
    headers: { Accept: `application/json;api-version=${apiVersion}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      filters: [{ criteria: [{ filterType: 7, value: id }] }],
      flags: 1 | 16 | 256, // Include versions, version properties and statistics.
    }),
  })
  const extension = (await response.json()).results[0].extensions[0]
  if (!extension || `${extension.publisher.publisherName}.${extension.extensionName}` !== id) {
    throw new Error(`No matching Marketplace listing for ${id}`)
  }
  const stable = extension.versions.find(({ properties }) =>
    !properties.some(({ key, value }) => key === 'Microsoft.VisualStudio.Code.PreRelease' && value === 'true')
  )
  assert(stable, `No stable version for ${id}`)
  const stats = Object.fromEntries(extension.statistics.map(s => [s.statisticName, s.value]))
  assert(Number.isSafeInteger(stats.install) && stats.install >= 0, `Missing install statistic for ${id}`)
  return {
    id,
    listing: `https://marketplace.visualstudio.com/items?itemName=${id}`,
    installs: stats.install,
    averageRating: stats.averagerating ?? null,
    ratingCount: stats.ratingcount ?? null,
    latestVersion: stable.version,
    engine: stable.properties.find(p => p.key === 'Microsoft.VisualStudio.Code.Engine').value,
    firstPublished: extension.publishedDate,
    releases: extension.versions.map(({ version, lastUpdated }) => ({ version, lastUpdated })),
  }
}

async function measure(id) {
  const extension = await getMarketplaceExtension(id)
  const [publisher, name] = id.split('.')
  const reviewsUrl = `${gallery}/publishers/${publisher}/extensions/${name}/reviews?api-version=${apiVersion}`
  const reviews = await (await request(reviewsUrl)).json()
  assert(Number.isSafeInteger(reviews.totalReviewCount), `Missing review count for ${id}`)
  // The Gallery omits ratingcount for unrated listings. Read the count displayed
  // on the public page, and leave it unknown if the site's markup changes.
  if (extension.ratingCount === null) {
    const page = await (await request(extension.listing)).text()
    const match = page.match(/class="ux-item-rating-count">\s*\(\s*<span>([\d,]+)<\/span>/)
    if (match) extension.ratingCount = Number(match[1].replaceAll(',', ''))
  }
  return { ...extension, reviewCount: reviews.totalReviewCount, reviewsUrl }
}

const start = '<!-- marketplace:start -->'
const end = '<!-- marketplace:end -->'

function renderReport({ measuredAt, extensions }) {
  const format = number => number.toLocaleString('en-US')
  const total = extensions.reduce((sum, extension) => sum + extension.installs, 0)
  const rows = extensions.map(e => `| [${e.id}](${e.listing}) | ${format(e.installs)} | ${e.averageRating ?? '—'} | ${e.ratingCount ?? 'unreported'} | [${e.reviewCount}](${e.reviewsUrl}) | ${e.latestVersion} | \`${e.engine}\` |`)
  return [
    start,
    `On **${measuredAt.slice(0, 10)} UTC**, the ${extensions.length} listings reported **${format(total)} cumulative installs** in total.`,
    '',
    '| Extension | Installs | Average stars | Ratings | Reviews | Highest stable version | VS Code engine |',
    '| --- | ---: | ---: | ---: | ---: | --- | --- |',
    ...rows,
    end,
  ].join('\n')
}

async function main(mode) {
  assert(['--refresh', '--check'].includes(mode), 'Usage: node tools/marketplace.mjs --refresh | --check')
  let snapshot
  if (mode === '--refresh') {
    const themesDirectory = new URL('../themes/', import.meta.url)
    const ids = []
    for (const entry of await readdir(themesDirectory, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue
      const manifest = JSON.parse(await readFile(new URL(`${entry.name}/package.json`, themesDirectory), 'utf8'))
      ids.push(`${manifest.publisher}.${manifest.name}`)
    }
    const extensions = await Promise.all(ids.sort().map(measure))
    snapshot = { measuredAt: new Date().toISOString(), extensions }
  } else {
    snapshot = JSON.parse(await readFile(snapshotFile, 'utf8'))
  }
  const existing = await readFile(reportFile, 'utf8')
  const from = existing.indexOf(start)
  const to = existing.indexOf(end)
  assert(from >= 0 && to > from, 'Missing Marketplace table markers')
  const report = existing.slice(0, from) + renderReport(snapshot) + existing.slice(to + end.length)
  if (mode === '--check') {
    assert.equal(existing, report, 'Run node tools/marketplace.mjs --refresh to update the table')
  } else {
    await writeFile(snapshotFile, JSON.stringify(snapshot, null, 2) + '\n')
    await writeFile(reportFile, report)
  }
  console.log(`Marketplace report matches ${snapshot.extensions.length} listings measured ${snapshot.measuredAt}.`)
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  await main(process.argv[2])
}
