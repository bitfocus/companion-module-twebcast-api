import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { UpdateActions } from '../src/actions.js'
import { UpdateFeedbacks } from '../src/feedbacks.js'
import {
	applyActionPoll,
	applyTrackPoll,
	createInitialState,
	getIndexedActionId,
	getIndexedToggleKey,
	getMainParticipantTrack,
	getMainScreenTrack,
	getSlotAtIndex,
	isSlotIndexActive,
	parseIndex,
} from '../src/state.js'
import { buildVariableDefinitions, buildVariableValues } from '../src/variables.js'

const SCREEN_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const PARTICIPANT_ID = '5e5ac4f0-5bd1-47f8-8651-10df692209f2'

function connectedState() {
	let state = applyTrackPoll(createInitialState(), {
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
					{ id: 3, name: 'Q&A' },
				],
			},
		],
	})
	state = applyActionPoll(state, {
		eventAction: ['action1', 'action3'],
		eventToggle: { toggle1: true, toggle2: false },
		emeeting: { running: false },
	})
	return { ...state, eventId: 'abc12', connection: 'ok' }
}

describe('getMainParticipantTrack / getMainScreenTrack', () => {
	it('picks participant+isMain and screen+isMain independently', () => {
		const state = connectedState()
		assert.equal(getMainParticipantTrack(state).id, PARTICIPANT_ID)
		assert.equal(getMainScreenTrack(state).id, SCREEN_ID)
	})

	it('falls back to the first matching type and returns null when none exist', () => {
		const participant = getMainParticipantTrack({
			tracks: [
				{ id: 's1', type: 'screen', isMain: true, slots: [] },
				{ id: 'p1', type: 'participant', isMain: false, slots: [] },
			],
		})
		assert.equal(participant.id, 'p1')

		assert.equal(
			getMainParticipantTrack({
				tracks: [{ id: 's1', type: 'screen', isMain: true, slots: [] }],
			}),
			null,
		)
		assert.equal(
			getMainScreenTrack({
				tracks: [{ id: 'p1', type: 'participant', isMain: true, slots: [] }],
			}),
			null,
		)
	})
})

describe('indexed slot helpers', () => {
	it('resolves 1-based slots and treats missing indexes as absent', () => {
		const track = getMainParticipantTrack(connectedState())
		assert.equal(getSlotAtIndex(track, 2).name, 'Welcome')
		assert.equal(getSlotAtIndex(track, 4), null)
		assert.equal(getSlotAtIndex(track, 0), null)
		assert.equal(getSlotAtIndex(null, 1), null)
		assert.equal(isSlotIndexActive(track, 2), true)
		assert.equal(isSlotIndexActive(track, 1), false)
		assert.equal(isSlotIndexActive(track, 99), false)
		assert.equal(parseIndex('3'), 3)
		assert.equal(parseIndex(0), null)
		assert.equal(parseIndex(31), null)
		assert.equal(parseIndex('nope'), null)
	})
})

describe('indexed action/toggle presence', () => {
	it('only treats numbered actions/toggles from get-all as existing', () => {
		const state = connectedState()
		assert.equal(getIndexedActionId(state, 1), 'action1')
		assert.equal(getIndexedActionId(state, 2), null)
		assert.equal(getIndexedActionId(state, 3), 'action3')
		assert.equal(getIndexedActionId(state, 7), null)
		assert.equal(getIndexedToggleKey(state, 1), 'toggle1')
		assert.equal(getIndexedToggleKey(state, 2), 'toggle2')
		assert.equal(getIndexedToggleKey(state, 3), null)
		assert.equal(getIndexedToggleKey(state, 7), null)
	})
})

describe('indexed variables', () => {
	it('always defines slots 1–26, actions 1–7, toggles 1–7, and fills empty holes', () => {
		const state = connectedState()
		const definitions = buildVariableDefinitions(state)
		const values = buildVariableValues(state, { eventId: 'abc12' })

		assert.equal(values.event_id, 'abc12')
		assert.equal(values.main_participant_track_name, 'Participants')
		assert.equal(values.main_participant_current_slot, 2)
		assert.equal(values.main_participant_slot_count, 3)
		assert.equal(values.main_screen_track_name, 'LED wall')
		assert.equal(values.main_screen_current_slot, 1)
		assert.equal(values.main_screen_slot_count, 2)

		assert.equal(values.participant_slot_1_name, '1')
		assert.equal(values.participant_slot_2_name, 'Welcome')
		assert.equal(values.participant_slot_3_name, 'Q&A')
		assert.equal(values.participant_slot_4_name, '')
		assert.equal(values.participant_slot_26_name, '')
		assert.equal(values.screen_slot_1_name, '1')
		assert.equal(values.screen_slot_2_name, 'Bumper')
		assert.equal(values.screen_slot_3_name, '')
		assert.equal(values.screen_slot_26_name, '')

		assert.equal(values.action_1_name, 'Action 1')
		assert.equal(values.action_2_name, '')
		assert.equal(values.action_3_name, 'Action 3')
		assert.equal(values.action_7_name, '')
		assert.equal(values.toggle_1_name, 'Toggle 1')
		assert.equal(values.toggle_1_state, 'ON')
		assert.equal(values.toggle_2_state, 'OFF')
		assert.equal(values.toggle_3_name, '')
		assert.equal(values.toggle_3_state, '')
		assert.equal(values.toggle_7_state, '')
		assert.equal(values.main_screen_attached, '')

		assert.ok(definitions.participant_slot_26_name)
		assert.ok(definitions.screen_slot_26_name)
		assert.ok(definitions.action_7_name)
		assert.ok(definitions.toggle_7_state)
		assert.ok(definitions.event_id)
		assert.ok(definitions.main_screen_attached)
	})
})

describe('indexed actions and feedbacks', () => {
	it('registers the main-track indexed action and feedback IDs', () => {
		const captured = { actions: null, feedbacks: null }
		const self = {
			state: connectedState(),
			getDefaultTrackId() {
				return PARTICIPANT_ID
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

		for (const id of [
			'main_participant_goto_slot_index',
			'main_participant_step',
			'main_screen_goto_slot_index',
			'main_screen_step',
			'main_screen_move_vertical',
			'main_screen_play_toggle',
			'main_screen_attach_toggle',
			'screen_track_step',
			'event_action_trigger_index',
			'event_toggle_set_index',
			'refresh_event_data',
			'emeeting_set',
			'next_slot',
			'screen_move_up',
		]) {
			assert.ok(captured.actions[id], `missing action ${id}`)
		}

		for (const id of [
			'main_participant_slot_index_active',
			'main_participant_slot_index_exists',
			'main_screen_slot_index_active',
			'main_screen_slot_index_exists',
			'event_action_index_exists',
			'event_action_index_ok',
			'event_toggle_index_exists',
			'event_toggle_index_active',
			'main_screen_attached',
			'screen_attached',
			'screen_track_has_prev',
			'screen_track_has_next',
			'screen_track_exists',
			'track_on_slot',
		]) {
			assert.ok(captured.feedbacks[id], `missing feedback ${id}`)
		}

		assert.equal(captured.feedbacks.main_participant_slot_index_active.callback({ options: { index: 2 } }), true)
		assert.equal(captured.feedbacks.main_participant_slot_index_exists.callback({ options: { index: 3 } }), true)
		assert.equal(captured.feedbacks.main_participant_slot_index_exists.callback({ options: { index: 4 } }), false)
		assert.equal(captured.feedbacks.main_screen_slot_index_active.callback({ options: { index: 1 } }), true)
		assert.equal(captured.feedbacks.event_action_index_exists.callback({ options: { index: 1 } }), true)
		assert.equal(captured.feedbacks.event_action_index_exists.callback({ options: { index: 2 } }), false)
		assert.equal(captured.feedbacks.event_action_index_exists.callback({ options: { index: 7 } }), false)
		assert.equal(captured.feedbacks.event_toggle_index_active.callback({ options: { index: 1 } }), true)
		assert.equal(captured.feedbacks.event_toggle_index_exists.callback({ options: { index: 3 } }), false)
		assert.equal(captured.feedbacks.event_toggle_index_active.callback({ options: { index: 3 } }), false)
		assert.equal(captured.feedbacks.main_screen_attached.callback({ options: {} }), false)
	})

	it('routes indexed callbacks to the main-track helpers', async () => {
		const calls = []
		const captured = { actions: null }
		const self = {
			state: connectedState(),
			getDefaultTrackId() {
				return PARTICIPANT_ID
			},
			setActionDefinitions(defs) {
				captured.actions = defs
			},
			runIndexedGoto: async (...args) => calls.push(['goto', ...args]),
			runIndexedTrackCommand: async (...args) => calls.push(['track', ...args]),
			runIndexedEventAction: async (...args) => calls.push(['action', ...args]),
			runIndexedEventToggle: async (...args) => calls.push(['toggle', ...args]),
			runEmeetingSet: async (...args) => calls.push(['emeeting', ...args]),
			pollNow: async () => calls.push(['poll']),
		}
		UpdateActions(self)

		await captured.actions.main_participant_goto_slot_index.callback({ options: { index: 4 } })
		await captured.actions.main_participant_step.callback({ options: { direction: 'previous' } })
		await captured.actions.main_screen_goto_slot_index.callback({ options: { index: 2 } })
		await captured.actions.main_screen_step.callback({ options: { direction: 'next' } })
		await captured.actions.main_screen_move_vertical.callback({ options: { direction: 'down' } })
		await captured.actions.main_screen_play_toggle.callback({ options: {} })
		await captured.actions.main_screen_attach_toggle.callback({ options: {} })
		await captured.actions.event_action_trigger_index.callback({ options: { index: 2 } })
		await captured.actions.event_toggle_set_index.callback({ options: { index: 1, mode: 'on' } })
		await captured.actions.refresh_event_data.callback({ options: {} })
		await captured.actions.emeeting_set.callback({ options: { mode: 'off' } })

		assert.deepEqual(calls, [
			['goto', 'participant', 4],
			['track', 'participant', 'movePrevious'],
			['goto', 'screen', 2],
			['track', 'screen', 'moveNext'],
			['track', 'screen', 'moveDown'],
			['track', 'screen', 'playToggle'],
			['track', 'screen', 'attachToggle'],
			['action', 2],
			['toggle', 1, 'on'],
			['poll'],
			['emeeting', 'off'],
		])
	})
})
