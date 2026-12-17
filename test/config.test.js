import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { resolveBaseUrl, validateConnectionConfig } from '../src/config.js'

describe('resolveBaseUrl', () => {
	it('uses live, stage, or a trimmed custom URL', () => {
		assert.equal(resolveBaseUrl({ environment: 'live' }), 'https://live.twebcast.com')
		assert.equal(resolveBaseUrl({ environment: 'stage' }), 'https://stage.twebcast.com')
		assert.equal(
			resolveBaseUrl({ environment: 'custom', customUrl: ' https://example.test/ ' }),
			'https://example.test',
		)
	})
})

describe('validateConnectionConfig poll clamp', () => {
	it('clamps to 500–10000 and defaults invalid values to 1000', () => {
		assert.equal(
			validateConnectionConfig({ eventId: 'abc12', pollInterval: 20000 }, { apiKey: 'k' }).pollInterval,
			10000,
		)
		assert.equal(
			validateConnectionConfig({ eventId: 'abc12', pollInterval: 'nope' }, { apiKey: 'k' }).pollInterval,
			1000,
		)
	})
})
