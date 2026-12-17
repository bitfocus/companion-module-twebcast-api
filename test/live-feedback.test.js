import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { combineRgb } from '@companion-module/base'
import { ApiClient, FailedPayloadError, readAttachedOrDetached } from '../src/api.js'
import { UpdateFeedbacks } from '../src/feedbacks.js'
import { ACTION_OK_FLASH_MS } from '../src/constants.js'
import TwebcastInstance, { clearActionFlashTimers, startActionOkFlash } from '../src/main.js'
import { UpdatePresets } from '../src/presets.js'
import { buildVariableValues } from '../src/variables.js'
import {
	applyActionPoll,
	applyCommandResult,
	applyScreenAttached,
	applyTrackPoll,
	createInitialState,
	isActionOkFlashing,
	isMainScreenAttached,
	isScreenAttached,
	mainScreenAttachedLabel,
	mergeEventToggles,
	setActionOkFlash,
} from '../src/state.js'

const SCREEN_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const PARTICIPANT_ID = '5e5ac4f0-5bd1-47f8-8651-10df692209f2'
const GREEN = { bgcolor: combineRgb(27, 138, 61), color: combineRgb(255, 255, 255) }
const SCREEN_ATTACHED_STYLE = { bgcolor: combineRgb(165, 216, 243), color: combineRgb(0, 0, 0) }

function jsonResponse(status, body, statusText = 'OK') {
	return {
		ok: status >= 200 && status < 300,
		status,
		statusText,
		text: async () => JSON.stringify(body),
	}
}

function twoTrackState() {
	return applyTrackPoll(createInitialState(), {
		tracks: [
			{
				id: SCREEN_ID,
				name: 'LED wall',
				type: 'screen',
				isMain: true,
				slot: 1,
				slots: [
					{ id: 1, name: 1 },
					{ id: 2, name: 'Bumper' },
				],
			},
			{
				id: PARTICIPANT_ID,
				name: 'Participants',
				type: 'participant',
				isMain: true,
				slot: 2,
				slots: [
					{ id: 1, name: 1 },
					{ id: 2, name: 'Welcome' },
				],
			},
		],
	})
}

describe('getAttached API', () => {
	it('GETs the attached endpoint', async () => {
		let captured
		const client = new ApiClient({
			baseUrl: 'https://live.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async (url, options) => {
				captured = { url, method: options.method }
				return jsonResponse(200, { success: true, attached: true })
			},
		})

		const attached = await client.getAttached(SCREEN_ID)
		assert.equal(attached.attached, true)
		assert.equal(
			captured.url,
			`https://live.twebcast.com/api/public/event/abc12/navigation/track/${SCREEN_ID}/attached`,
		)
		assert.equal(captured.method, 'GET')
	})
})

describe('readAttachedOrDetached', () => {
	it('returns attached=true without throwing', async () => {
		const api = {
			getAttached: async () => ({ success: true, attached: true }),
		}
		assert.equal(await readAttachedOrDetached(api, SCREEN_ID), true)
	})

	it('treats FailedPayloadError / no screen as detached and does not throw', async () => {
		const api = {
			getAttached: async () => {
				throw new FailedPayloadError({ success: false, reason: 'No screen present on track' })
			},
		}
		assert.equal(await readAttachedOrDetached(api, SCREEN_ID), false)
	})
})

describe('applyCommandResult targetTrackId', () => {
	it('updates only the targeted track when payload.slot is present', () => {
		const state = twoTrackState()
		const next = applyCommandResult(state, { success: true, slot: 2 }, SCREEN_ID)
		const screen = next.tracks.find((track) => track.id === SCREEN_ID)
		const participant = next.tracks.find((track) => track.id === PARTICIPANT_ID)
		assert.equal(screen.slot, 2)
		assert.equal(participant.slot, 2)
		assert.equal(next.lastResult, 'ok')
	})

	it('does not rewrite the main participant track when targetTrackId is omitted', () => {
		const state = twoTrackState()
		const next = applyCommandResult(state, { success: true, slot: 99 })
		const participant = next.tracks.find((track) => track.id === PARTICIPANT_ID)
		const screen = next.tracks.find((track) => track.id === SCREEN_ID)
		assert.equal(participant.slot, 2)
		assert.equal(screen.slot, 1)
	})
})

describe('screen attached state', () => {
	it('stores attach-toggle results and exposes attached/detached labels', () => {
		let state = twoTrackState()
		assert.equal(mainScreenAttachedLabel(state), '')
		assert.equal(isMainScreenAttached(state), false)

		state = applyScreenAttached(state, SCREEN_ID, true)
		assert.equal(isScreenAttached(state, SCREEN_ID), true)
		assert.equal(isMainScreenAttached(state), true)
		assert.equal(mainScreenAttachedLabel(state), 'attached')

		state = applyScreenAttached(state, SCREEN_ID, false)
		assert.equal(isMainScreenAttached(state), false)
		assert.equal(mainScreenAttachedLabel(state), 'detached')
	})
})

describe('builtin toggle merge', () => {
	it('merges PUT toggle results into eventToggle', () => {
		let state = applyActionPoll(twoTrackState(), {
			eventAction: [],
			eventToggle: { toggle2: false },
			emeeting: { running: false },
		})
		state = mergeEventToggles(state, { toggle2: true })
		assert.equal(state.eventToggle.toggle2, true)
	})
})

describe('get-all is the source of truth for actions and toggles', () => {
	it('only exposes toggle 2 when get-all returns only toggle2', async () => {
		const state = applyActionPoll(twoTrackState(), {
			eventAction: [],
			eventToggle: { toggle2: true },
		})
		const values = buildVariableValues(state)
		assert.equal(values.toggle_2_name, 'Toggle 2')
		assert.equal(values.toggle_2_state, 'ON')
		assert.equal(values.toggle_1_name, '')
		assert.equal(values.toggle_1_state, '')
		assert.equal(values.toggle_3_name, '')
		assert.equal(values.toggle_3_state, '')
		assert.equal(values.action_1_name, '')
		assert.equal(values.action_2_name, '')
		assert.equal(values.action_3_name, '')

		const captured = { feedbacks: null }
		const feedbackSelf = {
			state,
			getDefaultTrackId() {
				return PARTICIPANT_ID
			},
			setFeedbackDefinitions(defs) {
				captured.feedbacks = defs
			},
		}
		UpdateFeedbacks(feedbackSelf)
		assert.equal(captured.feedbacks.event_toggle_index_exists.callback({ options: { index: 2 } }), true)
		assert.equal(captured.feedbacks.event_toggle_index_active.callback({ options: { index: 2 } }), true)
		assert.equal(captured.feedbacks.event_toggle_index_exists.callback({ options: { index: 1 } }), false)
		assert.equal(captured.feedbacks.event_toggle_index_exists.callback({ options: { index: 3 } }), false)
		assert.equal(captured.feedbacks.event_toggle_index_active.callback({ options: { index: 1 } }), false)
		assert.equal(captured.feedbacks.event_action_index_exists.callback({ options: { index: 1 } }), false)
		assert.equal(captured.feedbacks.event_action_index_exists.callback({ options: { index: 2 } }), false)
		assert.equal(captured.feedbacks.event_action_index_exists.callback({ options: { index: 3 } }), false)

		const apiCalls = []
		const warnings = []
		const runner = {
			state,
			warnNoOp(message) {
				warnings.push(message)
			},
			async runApiCommand(...args) {
				apiCalls.push(args)
			},
		}
		await TwebcastInstance.prototype.runIndexedEventAction.call(runner, 1)
		await TwebcastInstance.prototype.runIndexedEventAction.call(runner, 2)
		await TwebcastInstance.prototype.runIndexedEventAction.call(runner, 3)
		await TwebcastInstance.prototype.runIndexedEventToggle.call(runner, 1)
		await TwebcastInstance.prototype.runIndexedEventToggle.call(runner, 3)
		assert.equal(apiCalls.length, 0)
		assert.ok(warnings.some((message) => message.includes('action 1')))
		assert.ok(warnings.some((message) => message.includes('toggle 1')))
		assert.ok(warnings.some((message) => message.includes('toggle 3')))

		await TwebcastInstance.prototype.runIndexedEventToggle.call(runner, 2)
		assert.deepEqual(apiCalls, [['toggleButton', 2]])
	})
})

describe('action ok flash', () => {
	it('sets and clears the per-index flash flag', () => {
		let state = createInitialState()
		state = setActionOkFlash(state, 2, true)
		assert.equal(isActionOkFlashing(state, 2), true)
		assert.equal(isActionOkFlashing(state, 1), false)
		state = setActionOkFlash(state, 2, false)
		assert.equal(isActionOkFlashing(state, 2), false)
	})

	it('clears the flash after the timeout and on destroy', async () => {
		const checks = []
		const self = {
			state: createInitialState(),
			destroyed: false,
			actionFlashTimers: Object.create(null),
			checkFeedbacks: (id) => checks.push(id),
		}

		startActionOkFlash(self, 1, 20)
		assert.equal(isActionOkFlashing(self.state, 1), true)
		assert.deepEqual(checks, ['event_action_index_ok'])

		await new Promise((resolve) => setTimeout(resolve, 40))
		assert.equal(isActionOkFlashing(self.state, 1), false)
		assert.deepEqual(checks, ['event_action_index_ok', 'event_action_index_ok'])

		startActionOkFlash(self, 3, 10_000)
		assert.equal(isActionOkFlashing(self.state, 3), true)
		clearActionFlashTimers(self)
		self.destroyed = true
		assert.equal(ACTION_OK_FLASH_MS, 1500)
	})
})

describe('live feedback styles and callbacks', () => {
	it('uses green active slot styles and attached / action-ok feedbacks', () => {
		const captured = { feedbacks: null, presets: null }
		const state = applyScreenAttached(twoTrackState(), SCREEN_ID, true)
		const self = {
			state: { ...state, eventToggle: { toggle1: true }, actionOkFlash: { 1: true } },
			getDefaultTrackId(types) {
				if (types?.includes('screen')) return SCREEN_ID
				return PARTICIPANT_ID
			},
			setFeedbackDefinitions(defs) {
				captured.feedbacks = defs
			},
			setPresetDefinitions(_structure, presets) {
				captured.presets = presets
			},
		}
		UpdateFeedbacks(self)
		UpdatePresets(self)

		assert.deepEqual(captured.feedbacks.main_participant_slot_index_active.defaultStyle, GREEN)
		assert.deepEqual(captured.feedbacks.main_screen_slot_index_active.defaultStyle, GREEN)
		assert.deepEqual(captured.feedbacks.event_toggle_index_active.defaultStyle, GREEN)
		assert.deepEqual(captured.feedbacks.event_action_index_ok.defaultStyle, GREEN)
		assert.deepEqual(captured.feedbacks.main_screen_attached.defaultStyle, SCREEN_ATTACHED_STYLE)
		assert.deepEqual(captured.feedbacks.screen_attached.defaultStyle, SCREEN_ATTACHED_STYLE)

		assert.equal(captured.feedbacks.main_screen_attached.callback({ options: {} }), true)
		assert.equal(captured.feedbacks.screen_attached.callback({ options: { trackId: SCREEN_ID } }), true)
		assert.equal(captured.feedbacks.event_toggle_index_active.callback({ options: { index: 1 } }), true)
		assert.equal(captured.feedbacks.event_toggle_index_active.callback({ options: { index: 2 } }), false)
		assert.equal(captured.feedbacks.event_action_index_ok.callback({ options: { index: 1 } }), true)
		assert.equal(captured.feedbacks.event_action_index_ok.callback({ options: { index: 2 } }), false)

		assert.equal(captured.presets.dyn_screen_attach.style.bgcolor, combineRgb(0, 0, 0))
		assert.equal(captured.presets.dyn_screen_attach.style.color, combineRgb(165, 216, 243))
		assert.equal(captured.presets.dyn_screen_attach.feedbacks[0].feedbackId, 'main_screen_attached')
		assert.deepEqual(captured.presets.dyn_participant_slot_1.feedbacks[1].style, GREEN)
		assert.deepEqual(captured.presets.dyn_screen_slot_1.feedbacks[1].style, GREEN)
		assert.equal(captured.presets.dyn_action_1.feedbacks[0].feedbackId, 'event_action_index_exists')
		assert.equal(captured.presets.dyn_action_1.feedbacks[0].isInverted, true)
		assert.equal(captured.presets.dyn_action_1.feedbacks[1].feedbackId, 'event_action_index_ok')
		assert.deepEqual(captured.presets.dyn_action_1.feedbacks[1].style, GREEN)
		assert.equal(captured.presets.dyn_toggle_1.feedbacks[0].feedbackId, 'event_toggle_index_exists')
		assert.equal(captured.presets.dyn_toggle_1.feedbacks[0].isInverted, true)
		assert.equal(captured.presets.dyn_toggle_1.feedbacks[1].feedbackId, 'event_toggle_index_active')
		assert.deepEqual(captured.presets.dyn_toggle_1.feedbacks[1].style, GREEN)
	})
})
