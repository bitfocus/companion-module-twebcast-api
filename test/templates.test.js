import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { UpdateActions } from '../src/actions.js'
import { UpdateFeedbacks } from '../src/feedbacks.js'
import { generateSmallConfig, generateXlConfig } from '../scripts/generate-templates.js'
import { createInitialState } from '../src/state.js'
import { buildVariableDefinitions } from '../src/variables.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const VARIABLE_RE = /\$\(twebcast:([a-zA-Z0-9_]+)\)/g

function loadTemplate(name) {
	return JSON.parse(readFileSync(join(root, 'templates', name), 'utf8'))
}

function walk(value, visit) {
	if (Array.isArray(value)) {
		value.forEach((item) => walk(item, visit))
		return
	}
	if (value && typeof value === 'object') {
		visit(value)
		for (const nested of Object.values(value)) walk(nested, visit)
	}
}

function collectRefs(config) {
	const actions = new Set()
	const feedbacks = new Set()
	const variables = new Set()
	const text = JSON.stringify(config)
	for (const match of text.matchAll(VARIABLE_RE)) {
		variables.add(match[1])
	}
	walk(config, (node) => {
		if (node.instance === 'twebcast' && typeof node.action === 'string') {
			actions.add(node.action)
		}
		if (node.instance_id === 'twebcast' && typeof node.type === 'string') {
			feedbacks.add(node.type)
		}
	})
	return { actions, feedbacks, variables }
}

function moduleDefinitions() {
	const captured = { actions: {}, feedbacks: {} }
	const self = {
		state: createInitialState(),
		getDefaultTrackId() {
			return ''
		},
		setActionDefinitions(defs) {
			captured.actions = defs
		},
		setFeedbackDefinitions(defs) {
			captured.feedbacks = defs
		},
	}
	UpdateActions(self)
	UpdateFeedbacks(self)
	return {
		actions: captured.actions,
		feedbacks: captured.feedbacks,
		variables: buildVariableDefinitions(createInitialState()),
	}
}

function assertTemplate(name, generated, { minRow, maxRow, minColumn, maxColumn, pageCount }) {
	const committed = loadTemplate(name)
	assert.deepEqual(committed, generated)
	assert.equal(committed.version, 4)
	assert.equal(committed.type, 'full')
	assert.equal(Object.keys(committed.pages).length, pageCount)

	const instance = committed.instances.twebcast
	assert.equal(instance.instance_type, 'twebcast-api')
	assert.equal(instance.label, 'twebcast')
	assert.equal(instance.config.apiKey, '')
	assert.equal(instance.config.eventId, '')
	assert.equal(instance.config.baseUrl, 'https://live.twebcast.com')

	const blob = JSON.stringify(committed)
	assert.equal(instance.config.apiKey, '')
	assert.equal(instance.config.eventId, '')
	assert.equal(/Bearer [A-Za-z0-9._-]{8,}/.test(blob), false)
	assert.equal(/live\.twebcast\.com\/api\//.test(blob), false)

	for (const page of Object.values(committed.pages)) {
		assert.deepEqual(page.gridSize, { minRow, maxRow, minColumn, maxColumn })
		for (const key of Object.keys(page.controls)) {
			const [row, column] = key.split('/').map(Number)
			assert.ok(row >= minRow && row <= maxRow, `row ${row} out of grid`)
			assert.ok(column >= minColumn && column <= maxColumn, `column ${column} out of grid`)
		}
	}

	const defs = moduleDefinitions()
	const refs = collectRefs(committed)
	for (const actionId of refs.actions) {
		assert.ok(defs.actions[actionId], `template ${name} references unknown action ${actionId}`)
	}
	for (const feedbackId of refs.feedbacks) {
		assert.ok(defs.feedbacks[feedbackId], `template ${name} references unknown feedback ${feedbackId}`)
	}
	for (const variableId of refs.variables) {
		assert.ok(defs.variables[variableId], `template ${name} references unknown variable ${variableId}`)
	}
}

describe('companionconfig templates', () => {
	it('validates the XL template against module definitions', () => {
		assertTemplate('twebcast-streamdeck-xl.companionconfig', generateXlConfig(), {
			minRow: 0,
			maxRow: 3,
			minColumn: 0,
			maxColumn: 7,
			pageCount: 5,
		})
	})

	it('validates the Small template against module definitions', () => {
		assertTemplate('twebcast-streamdeck-small.companionconfig', generateSmallConfig(), {
			minRow: 0,
			maxRow: 2,
			minColumn: 0,
			maxColumn: 4,
			pageCount: 6,
		})
	})
})
