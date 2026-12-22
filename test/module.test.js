import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { getConfigFields, validateConnectionConfig } from '../src/config.js'
import TwebcastInstance, { UpgradeScripts } from '../src/main.js'

const require = createRequire(import.meta.url)

describe('module entrypoint', () => {
	it('exports a default InstanceBase subclass and UpgradeScripts without runEntrypoint', () => {
		assert.equal(typeof TwebcastInstance, 'function')
		assert.equal(typeof TwebcastInstance.prototype.init, 'function')
		assert.equal(TwebcastInstance.prototype.init.length, 3)
		assert.equal(typeof TwebcastInstance.prototype.configUpdated, 'function')
		assert.equal(TwebcastInstance.prototype.configUpdated.length, 2)
		assert.equal(typeof TwebcastInstance.prototype.destroy, 'function')
		assert.equal(typeof TwebcastInstance.prototype.getConfigFields, 'function')
		assert.equal(Array.isArray(UpgradeScripts), true)
		assert.equal(typeof TwebcastInstance.prototype.pollNow, 'function')
		assert.equal('checkAllFeedbacks' in TwebcastInstance.prototype, true)

		const source = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8')
		assert.equal(source.includes('runEntrypoint'), false)
		assert.match(source, /export default class/)
		assert.match(source, /export \{ UpgradeScripts \}/)
	})

	it('cannot be constructed without a Companion host context', () => {
		assert.throws(() => new TwebcastInstance({}), /constructed incorrectly/)
	})
})

describe('config fields', () => {
	it('uses secret-text for the API key and hides custom URL unless Custom is selected', () => {
		const fields = getConfigFields()
		const apiKey = fields.find((field) => field.id === 'apiKey')
		const customUrl = fields.find((field) => field.id === 'customUrl')
		const environment = fields.find((field) => field.id === 'environment')
		const eventId = fields.find((field) => field.id === 'eventId')

		assert.equal(apiKey.type, 'secret-text')
		assert.equal(environment.disableAutoExpression, true)
		assert.deepEqual(
			environment.choices.map((choice) => choice.id),
			['live', 'custom'],
		)
		assert.equal(customUrl.isVisibleExpression, `$(options:environment) === 'custom'`)
		assert.equal(eventId.default, '')
		assert.equal(
			fields.some((field) =>
				String(field.value || '')
					.toLowerCase()
					.includes('organisation'),
			),
			true,
		)
	})

	it('requires event id and api key, trims whitespace, and clamps poll interval', () => {
		assert.equal(validateConnectionConfig({ eventId: '  ' }, { apiKey: 'key' }).ok, false)
		assert.equal(validateConnectionConfig({ eventId: 'abc12' }, { apiKey: '' }).ok, false)
		assert.equal(
			validateConnectionConfig({ eventId: 'abc12', environment: 'custom', customUrl: '' }, { apiKey: 'key' }).ok,
			false,
		)

		const ok = validateConnectionConfig(
			{ eventId: '  abc12  ', environment: 'live', pollInterval: 50 },
			{ apiKey: '  token  ' },
		)
		assert.equal(ok.ok, true)
		assert.equal(ok.eventId, 'abc12')
		assert.equal(ok.apiKey, 'token')
		assert.equal(ok.baseUrl, 'https://live.twebcast.com')
		assert.equal(ok.pollInterval, 500)
	})
})

describe('installed companion API 2.2', () => {
	it('matches @companion-module/base 2.2.x exports used by this module', () => {
		const pkg = require('../node_modules/@companion-module/base/package.json')
		assert.match(pkg.version, /^2\.2\./)

		const manifest = JSON.parse(readFileSync(new URL('../companion/manifest.json', import.meta.url), 'utf8'))
		assert.equal(manifest.type, 'connection')
		assert.equal(manifest.name, 'Twebcast')
		assert.equal(manifest.shortname, 'twebcast')
		assert.equal(manifest.manufacturer, 'Twebcast')
		assert.deepEqual(manifest.products, ['Twebcast'])
		assert.equal(manifest.runtime.type, 'node26')
		assert.equal(manifest.runtime.api, 'nodejs-ipc')
		assert.equal(manifest.runtime.entrypoint, '../src/main.js')
		assert.equal(manifest.repository.includes('github.com/bitfocus/companion-module-twebcast-api'), true)
		assert.equal(manifest.bugs.includes('github.com/bitfocus/companion-module-twebcast-api/issues'), true)
	})
})
