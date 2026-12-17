import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import {
	assertTagMatchesVersion,
	expectedTag,
	findMatchingTgz,
	isPrereleaseTag,
	readPackageMeta,
	sanitizeTgzPart,
} from '../scripts/release-assets.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const workflow = readFileSync(join(root, '.github/workflows/release.yml'), 'utf8')

describe('release workflow YAML', () => {
	it('triggers on v* tags with contents:write and the required steps', () => {
		assert.match(workflow, /^name: Release\n/m)
		assert.match(workflow, /\non:\n {2}push:\n {4}tags:\n {6}- 'v\*'\n/)
		assert.match(workflow, /\npermissions:\n {2}contents: write\n/)
		assert.match(workflow, /\n {4}runs-on: ubuntu-latest\n/)
		assert.match(workflow, /uses: actions\/checkout@v4/)
		assert.match(workflow, /uses: actions\/setup-node@v4/)
		assert.match(workflow, /node-version: '22'/)
		assert.match(workflow, /run: corepack enable/)
		assert.match(workflow, /yarn install --immutable/)
		assert.match(workflow, /node scripts\/release-assets\.js verify-tag "\$GITHUB_REF_NAME"/)
		assert.match(workflow, /run: yarn test/)
		assert.match(workflow, /run: yarn check/)
		assert.match(workflow, /run: yarn package/)
		assert.match(workflow, /node scripts\/release-assets\.js locate/)
		assert.match(workflow, /gh release create "\$GITHUB_REF_NAME"/)
		assert.match(workflow, /--generate-notes/)
		assert.match(workflow, /\[\[ "\$GITHUB_REF_NAME" == \*-\* \]\]/)
		assert.match(workflow, /extra\+=\(--prerelease\)/)
		assert.ok(workflow.includes('GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}'))
		assert.equal(workflow.includes('softprops/action-gh-release'), false)
		assert.equal(workflow.includes('ncipollo/release-action'), false)
	})
})

describe('tag / version check', () => {
	it('accepts v + package.json version and rejects mismatches', () => {
		assert.equal(expectedTag('0.1.0'), 'v0.1.0')
		assert.equal(assertTagMatchesVersion('v0.1.0', '0.1.0'), 'v0.1.0')
		assert.equal(assertTagMatchesVersion('v1.0.0-beta.1', '1.0.0-beta.1'), 'v1.0.0-beta.1')

		assert.throws(() => assertTagMatchesVersion('v0.2.0', '0.1.0'), /does not match package\.json version '0\.1\.0' \(expected 'v0\.1\.0'\)/)
		assert.throws(() => assertTagMatchesVersion('0.1.0', '0.1.0'), /expected 'v0\.1\.0'/)
	})

	it('treats tags with a hyphen as prereleases', () => {
		assert.equal(isPrereleaseTag('v1.0.0'), false)
		assert.equal(isPrereleaseTag('v1.0.0-beta.1'), true)
		assert.equal(isPrereleaseTag('v1.0.0-rc.2'), true)
	})
})

describe('.tgz glob matching', () => {
	it('selects the companion-module-build filename for this package', () => {
		const meta = readPackageMeta(root)
		assert.equal(meta.packageName, 'companion-module-twebcast-api')
		assert.equal(meta.manifestId, 'twebcast-api')
		assert.equal(sanitizeTgzPart(`${meta.manifestId}-${meta.version}`), `twebcast-api-${meta.version}`)

		assert.equal(
			findMatchingTgz([`twebcast-api-${meta.version}.tgz`, 'unrelated.tgz'], meta),
			`twebcast-api-${meta.version}.tgz`,
		)
		assert.equal(
			findMatchingTgz([`companion-module-twebcast-api-${meta.version}.tgz`], meta),
			`companion-module-twebcast-api-${meta.version}.tgz`,
		)
	})

	it('ignores other versions and fails unless exactly one match exists', () => {
		const meta = { packageName: 'companion-module-twebcast-api', version: '0.1.0', manifestId: 'twebcast-api' }
		assert.throws(() => findMatchingTgz(['twebcast-api-0.2.0.tgz', 'notes.tgz'], meta), /Found: none/)
		assert.throws(
			() =>
				findMatchingTgz(
					['twebcast-api-0.1.0.tgz', 'companion-module-twebcast-api-0.1.0.tgz'],
					meta,
				),
			/Found: twebcast-api-0\.1\.0\.tgz, companion-module-twebcast-api-0\.1\.0\.tgz/,
		)
	})
})

describe('release-assets CLI', () => {
	it('verify-tag succeeds for the matching tag and fails with a clear error otherwise', () => {
		const script = join(root, 'scripts/release-assets.js')
		const version = readPackageMeta(root).version
		const ok = spawnSync(process.execPath, [script, 'verify-tag', `v${version}`], { encoding: 'utf8' })
		assert.equal(ok.status, 0, ok.stderr)
		assert.match(ok.stdout, /matches package\.json version/)

		const bad = spawnSync(process.execPath, [script, 'verify-tag', 'v9.9.9'], { encoding: 'utf8' })
		assert.equal(bad.status, 1)
		assert.match(bad.stderr, /does not match package\.json version/)
		assert.ok(bad.stderr.includes(`expected 'v${version}'`))
	})

	it('locate prints the built .tgz and both templates when they exist', () => {
		const dir = mkdtempSync(join(tmpdir(), 'twebcast-release-'))
		mkdirSync(join(dir, 'templates'))
		mkdirSync(join(dir, 'companion'))
		writeFileSync(
			join(dir, 'package.json'),
			JSON.stringify({ name: 'companion-module-twebcast-api', version: '0.1.0' }),
		)
		writeFileSync(join(dir, 'companion/manifest.json'), JSON.stringify({ id: 'twebcast-api' }))
		writeFileSync(join(dir, 'twebcast-api-0.1.0.tgz'), 'pkg')
		writeFileSync(join(dir, 'templates/twebcast-streamdeck-xl.companionconfig'), '{}')
		writeFileSync(join(dir, 'templates/twebcast-streamdeck-small.companionconfig'), '{}')

		const script = join(root, 'scripts/release-assets.js')
		const result = spawnSync(process.execPath, [script, 'locate'], { cwd: dir, encoding: 'utf8' })
		assert.equal(result.status, 0, result.stderr)
		assert.equal(
			result.stdout.trim(),
			[
				'twebcast-api-0.1.0.tgz',
				'templates/twebcast-streamdeck-xl.companionconfig',
				'templates/twebcast-streamdeck-small.companionconfig',
			].join('\n'),
		)
	})
})
