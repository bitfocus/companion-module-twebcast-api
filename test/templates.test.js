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
const NUMERIC_KEY = /^(0|[1-9][0-9]*)$/

const XL_PAGE_COUNTS = {
	1: { total: 20, buttons: 17, slots: 0 },
	2: { total: 32, buttons: 29, slots: 26 },
	3: { total: 10, buttons: 7, slots: 0 },
	4: { total: 18, buttons: 15, slots: 0 },
	5: { total: 32, buttons: 29, slots: 23 },
}

const SMALL_PAGE_COUNTS = {
	1: { total: 15, buttons: 13, slots: 0 },
	2: { total: 15, buttons: 13, slots: 12 },
	3: { total: 9, buttons: 7, slots: 0 },
	4: { total: 11, buttons: 9, slots: 0 },
	5: { total: 15, buttons: 13, slots: 12 },
	6: { total: 9, buttons: 7, slots: 0 },
}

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

function eachControl(page, visit) {
	for (const [rowKey, columns] of Object.entries(page.controls)) {
		assert.equal(rowKey.includes('/'), false, `row key must not contain "/": ${rowKey}`)
		assert.match(rowKey, NUMERIC_KEY, `row key must be numeric: ${rowKey}`)
		assert.equal(typeof columns, 'object')
		assert.notEqual(columns, null)
		assert.equal(Array.isArray(columns), false)

		for (const [columnKey, control] of Object.entries(columns)) {
			assert.equal(columnKey.includes('/'), false, `column key must not contain "/": ${columnKey}`)
			assert.match(columnKey, NUMERIC_KEY, `column key must be numeric: ${columnKey}`)
			visit(Number(rowKey), Number(columnKey), control)
		}
	}
}

function isSlotButton(control) {
	const actions = control?.steps?.['0']?.action_sets?.down
	if (!Array.isArray(actions)) return false
	return actions.some(
		(action) =>
			action.action === 'main_participant_goto_slot_index' || action.action === 'main_screen_goto_slot_index',
	)
}

function assertButtonShape(control, location) {
	assert.equal(control.type, 'button', location)
	assert.equal(control.style.textExpression, false, `${location} style.textExpression`)
	assert.equal(control.style.png64, null, `${location} style.png64`)
	assert.equal(control.style.alignment, 'center:center', `${location} style.alignment`)
	assert.equal(control.style.pngalignment, 'center:center', `${location} style.pngalignment`)
	assert.equal(control.style.show_topbar, 'default', `${location} style.show_topbar`)
	assert.equal(typeof control.style.text, 'string', `${location} style.text`)
	assert.ok('size' in control.style, `${location} style.size`)
	assert.equal(typeof control.style.color, 'number', `${location} style.color`)
	assert.equal(typeof control.style.bgcolor, 'number', `${location} style.bgcolor`)

	const step = control.steps['0']
	assert.ok(step, `${location} missing steps["0"]`)
	assert.deepEqual(step.options, { runWhileHeld: [] }, `${location} step options`)
	assert.ok(Array.isArray(step.action_sets.down), `${location} action_sets.down`)
	assert.deepEqual(step.action_sets.up, [], `${location} action_sets.up`)

	assert.ok(Array.isArray(control.feedbacks), `${location} feedbacks`)
	for (const feedback of control.feedbacks) {
		assert.equal(typeof feedback.id, 'string', `${location} feedback.id`)
		assert.equal(typeof feedback.type, 'string', `${location} feedback.type`)
		assert.equal(feedback.instance_id, 'twebcast', `${location} feedback.instance_id`)
		assert.equal(typeof feedback.options, 'object', `${location} feedback.options`)
		assert.equal(typeof feedback.style, 'object', `${location} feedback.style`)
		assert.equal(typeof feedback.isInverted, 'boolean', `${location} feedback.isInverted`)
		assert.deepEqual(feedback.children, [], `${location} feedback.children`)
	}
}

function assertTemplate(name, generated, { minRow, maxRow, minColumn, maxColumn, pageCount, pageCounts }) {
	const committed = loadTemplate(name)
	assert.deepEqual(committed, generated)
	assert.equal(committed.version, 4)
	assert.equal(committed.type, 'full')
	assert.deepEqual(committed.triggers, {})
	assert.deepEqual(committed.custom_variables, {})
	assert.deepEqual(committed.surfaces, {})
	assert.deepEqual(committed.surfaceGroups, {})
	assert.equal(Object.keys(committed.pages).length, pageCount)

	const instance = committed.instances.twebcast
	assert.equal(instance.instance_type, 'twebcast-api')
	assert.equal(instance.label, 'twebcast')
	assert.equal(instance.config.apiKey, '')
	assert.equal(instance.config.eventId, '')
	assert.equal(instance.config.baseUrl, 'https://live.twebcast.com')

	const blob = JSON.stringify(committed)
	assert.equal(/Bearer [A-Za-z0-9._-]{8,}/.test(blob), false)
	assert.equal(/live\.twebcast\.com\/api\//.test(blob), false)
	assert.equal(blob.includes('"0/0"'), false, `${name} must not use flat "row/col" control keys`)

	for (const [pageId, page] of Object.entries(committed.pages)) {
		assert.deepEqual(page.gridSize, { minRow, maxRow, minColumn, maxColumn })
		assert.equal(typeof page.controls, 'object')
		assert.notEqual(page.controls, null)

		let total = 0
		let buttons = 0
		let slots = 0
		eachControl(page, (row, column, control) => {
			assert.ok(row >= minRow && row <= maxRow, `${name} page ${pageId} row ${row} out of grid`)
			assert.ok(column >= minColumn && column <= maxColumn, `${name} page ${pageId} column ${column} out of grid`)
			total += 1
			if (control.type === 'button') {
				buttons += 1
				assertButtonShape(control, `${name} page ${pageId} ${row}/${column}`)
				if (isSlotButton(control)) slots += 1
			}
		})

		const expected = pageCounts[pageId]
		assert.ok(expected, `${name} missing expected counts for page ${pageId}`)
		assert.ok(total > 0, `${name} page ${pageId} has no controls`)
		assert.equal(total, expected.total, `${name} page ${pageId} total controls`)
		assert.equal(buttons, expected.buttons, `${name} page ${pageId} button count`)
		assert.equal(slots, expected.slots, `${name} page ${pageId} slot button count`)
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
			pageCounts: XL_PAGE_COUNTS,
		})
	})

	it('validates the Small template against module definitions', () => {
		assertTemplate('twebcast-streamdeck-small.companionconfig', generateSmallConfig(), {
			minRow: 0,
			maxRow: 2,
			minColumn: 0,
			maxColumn: 4,
			pageCount: 6,
			pageCounts: SMALL_PAGE_COUNTS,
		})
	})
})
