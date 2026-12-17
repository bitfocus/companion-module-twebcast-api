import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { UpdateActions } from '../src/actions.js'
import { UpdateFeedbacks } from '../src/feedbacks.js'
import TwebcastInstance from '../src/main.js'
import { UpdatePresets } from '../src/presets.js'
import {
	applyScreenAttached,
	applyTrackPoll,
	createInitialState,
	getMainScreenTrack,
	getScreenTracks,
	getSelectedScreenTrack,
	getSelectedScreenTrackIndex,
	getSlotAtIndex,
	hasNextScreenTrack,
	hasPrevScreenTrack,
	isSlotIndexActive,
	stepSelectedScreenTrack,
} from '../src/state.js'
import { buildVariableValues } from '../src/variables.js'

const SCREEN_A = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const SCREEN_B = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
const SCREEN_C = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
const PARTICIPANT_ID = '5e5ac4f0-5bd1-47f8-8651-10df692209f2'

function screenTrack(id, { name, isMain = false, slot = 1, slots } = {}) {
	return {
		id,
		name: name ?? id,
		type: 'screen',
		isMain,
		slot,
		slots: slots ?? [
			{ id: 1, name: `${name || id} 1` },
			{ id: 2, name: `${name || id} 2` },
		],
	}
}

function multiScreenPayload() {
	return {
		tracks: [
			screenTrack(SCREEN_A, { name: 'LED wall', isMain: true, slot: 1 }),
			{
				id: PARTICIPANT_ID,
				name: 'Participants',
				type: 'participant',
				isMain: true,
				slot: 2,
				slots: [{ id: 1, name: 'Welcome' }],
			},
			screenTrack(SCREEN_B, { name: 'Confidence', isMain: false, slot: 2 }),
			screenTrack(SCREEN_C, { name: 'Overflow', isMain: false, slot: 1 }),
		],
	}
}

describe('selected screen track helpers', () => {
	it('defaults to screen+isMain and hides prev/next when there is only one screen', () => {
		const state = applyTrackPoll(createInitialState(), {
			tracks: [
				screenTrack(SCREEN_A, { name: 'LED wall', isMain: true }),
				{ id: PARTICIPANT_ID, name: 'Participants', type: 'participant', isMain: true, slot: 1, slots: [] },
			],
		})
		assert.equal(getScreenTracks(state).length, 1)
		assert.equal(state.selectedScreenTrackId, SCREEN_A)
		assert.equal(getSelectedScreenTrack(state).id, SCREEN_A)
		assert.equal(getMainScreenTrack(state).id, SCREEN_A)
		assert.equal(getSelectedScreenTrackIndex(state), 1)
		assert.equal(hasPrevScreenTrack(state), false)
		assert.equal(hasNextScreenTrack(state), false)

		const values = buildVariableValues(state)
		assert.equal(values.selected_screen_track_index, '1')
		assert.equal(values.selected_screen_track_count, '1')
		assert.equal(values.selected_screen_track_name, 'LED wall')
		assert.equal(values.selected_screen_track_label, 'Track 1\nLED wall')
		assert.equal(values.screen_track_prev_label, '')
		assert.equal(values.screen_track_next_label, '')

		const stepped = stepSelectedScreenTrack(state, 'next')
		assert.equal(stepped.selectedScreenTrackId, SCREEN_A)
		assert.equal(stepSelectedScreenTrack(state, 'previous').selectedScreenTrackId, SCREEN_A)
	})

	it('steps forward and backward across multiple screen tracks and clamps at the ends', () => {
		let state = applyTrackPoll(createInitialState(), multiScreenPayload())
		assert.deepEqual(
			getScreenTracks(state).map((track) => track.id),
			[SCREEN_A, SCREEN_B, SCREEN_C],
		)
		assert.equal(state.selectedScreenTrackId, SCREEN_A)
		assert.equal(hasPrevScreenTrack(state), false)
		assert.equal(hasNextScreenTrack(state), true)
		assert.equal(buildVariableValues(state).screen_track_next_label, 'TRACK >')
		assert.equal(buildVariableValues(state).screen_track_prev_label, '')

		state = stepSelectedScreenTrack(state, 'next')
		assert.equal(state.selectedScreenTrackId, SCREEN_B)
		assert.equal(getSelectedScreenTrackIndex(state), 2)
		assert.equal(hasPrevScreenTrack(state), true)
		assert.equal(hasNextScreenTrack(state), true)
		assert.equal(buildVariableValues(state).selected_screen_track_label, 'Track 2\nConfidence')
		assert.equal(buildVariableValues(state).screen_track_prev_label, '< TRACK')

		state = stepSelectedScreenTrack(state, 'next')
		assert.equal(state.selectedScreenTrackId, SCREEN_C)
		assert.equal(getSelectedScreenTrackIndex(state), 3)
		assert.equal(hasNextScreenTrack(state), false)
		assert.equal(stepSelectedScreenTrack(state, 'next').selectedScreenTrackId, SCREEN_C)

		state = stepSelectedScreenTrack(state, 'previous')
		assert.equal(state.selectedScreenTrackId, SCREEN_B)
		state = stepSelectedScreenTrack(state, 'previous')
		assert.equal(state.selectedScreenTrackId, SCREEN_A)
		assert.equal(stepSelectedScreenTrack(state, 'previous').selectedScreenTrackId, SCREEN_A)
	})

	it('preserves the selected screen across applyTrackPoll and falls back when it disappears', () => {
		let state = applyTrackPoll(createInitialState(), multiScreenPayload())
		state = stepSelectedScreenTrack(state, 'next')
		assert.equal(state.selectedScreenTrackId, SCREEN_B)

		state = applyTrackPoll(state, multiScreenPayload())
		assert.equal(state.selectedScreenTrackId, SCREEN_B)

		state = applyTrackPoll(state, {
			tracks: [
				screenTrack(SCREEN_A, { name: 'LED wall', isMain: true }),
				screenTrack(SCREEN_C, { name: 'Overflow' }),
			],
		})
		assert.equal(state.selectedScreenTrackId, SCREEN_A)
		assert.equal(getSelectedScreenTrack(state).id, SCREEN_A)
	})

	it('makes main_screen_* slots follow the selected screen track', () => {
		let state = applyTrackPoll(createInitialState(), multiScreenPayload())
		assert.equal(getMainScreenTrack(state).id, SCREEN_A)
		assert.equal(getSlotAtIndex(getMainScreenTrack(state), 1).name, 'LED wall 1')
		assert.equal(isSlotIndexActive(getMainScreenTrack(state), 1), true)
		assert.equal(buildVariableValues(state).main_screen_current_slot, 1)
		assert.equal(buildVariableValues(state).screen_slot_1_name, 'LED wall 1')

		state = applyScreenAttached(state, SCREEN_A, true)
		state = applyScreenAttached(state, SCREEN_B, false)
		assert.equal(buildVariableValues(state).main_screen_attached, 'attached')

		state = stepSelectedScreenTrack(state, 'next')
		assert.equal(getMainScreenTrack(state).id, SCREEN_B)
		assert.equal(buildVariableValues(state).main_screen_attached, 'detached')
		assert.equal(getSlotAtIndex(getMainScreenTrack(state), 2).name, 'Confidence 2')
		assert.equal(isSlotIndexActive(getMainScreenTrack(state), 2), true)
		assert.equal(isSlotIndexActive(getMainScreenTrack(state), 1), false)
		assert.equal(buildVariableValues(state).main_screen_track_name, 'Confidence')
		assert.equal(buildVariableValues(state).main_screen_current_slot, 2)
		assert.equal(buildVariableValues(state).screen_slot_1_name, 'Confidence 1')
		assert.equal(buildVariableValues(state).screen_slot_2_name, 'Confidence 2')
	})

	it('falls back to the default screen when selectedScreenTrackId is stale', () => {
		let state = applyTrackPoll(createInitialState(), multiScreenPayload())
		state = { ...state, selectedScreenTrackId: 'missing-id' }
		assert.equal(getSelectedScreenTrack(state).id, SCREEN_A)
		assert.equal(getMainScreenTrack(state).id, SCREEN_A)
	})

	it('uses Track N without a name line when the screen has no name', () => {
		const state = applyTrackPoll(createInitialState(), {
			tracks: [screenTrack(SCREEN_A, { name: '', isMain: true })],
		})
		const values = buildVariableValues(state)
		assert.equal(values.selected_screen_track_label, 'Track 1')
		assert.equal(values.selected_screen_track_name, '')
	})

	it('returns null helpers when there are no screen tracks', () => {
		const state = applyTrackPoll(createInitialState(), {
			tracks: [{ id: PARTICIPANT_ID, name: 'Participants', type: 'participant', isMain: true, slot: 1, slots: [] }],
		})
		assert.equal(getSelectedScreenTrack(state), null)
		assert.equal(getMainScreenTrack(state), null)
		assert.equal(getSelectedScreenTrackIndex(state), 0)
		assert.equal(state.selectedScreenTrackId, null)
		assert.equal(buildVariableValues(state).selected_screen_track_label, '')
		assert.equal(buildVariableValues(state).selected_screen_track_index, '')
		assert.equal(buildVariableValues(state).selected_screen_track_count, '0')
	})
})

describe('screen_track_step action', () => {
	it('registers the step action and prev/next/exists feedbacks', () => {
		const captured = { actions: null, feedbacks: null, presets: null, structure: null }
		const state = applyTrackPoll(createInitialState(), multiScreenPayload())
		const self = {
			state,
			getDefaultTrackId(types) {
				if (types?.includes('screen')) return SCREEN_A
				return PARTICIPANT_ID
			},
			setActionDefinitions(defs) {
				captured.actions = defs
			},
			setFeedbackDefinitions(defs) {
				captured.feedbacks = defs
			},
			setPresetDefinitions(structure, presets) {
				captured.structure = structure
				captured.presets = presets
			},
		}
		UpdateActions(self)
		UpdateFeedbacks(self)
		UpdatePresets(self)

		assert.ok(captured.actions.screen_track_step)
		assert.equal(captured.feedbacks.screen_track_has_prev.callback({ options: {} }), false)
		assert.equal(captured.feedbacks.screen_track_has_next.callback({ options: {} }), true)
		assert.equal(captured.feedbacks.screen_track_exists.callback({ options: {} }), true)

		self.state = stepSelectedScreenTrack(state, 'next')
		assert.equal(captured.feedbacks.screen_track_has_prev.callback({ options: {} }), true)

		assert.equal(captured.presets.screen_track_prev.steps[0].down[0].actionId, 'screen_track_step')
		assert.equal(captured.presets.screen_track_next.steps[0].down[0].options.direction, 'next')
		assert.equal(captured.presets.screen_track_label.steps[0].down.length, 0)
		const screenSection = captured.structure.find((section) => section.id === 'screen_controls')
		assert.ok(screenSection.definitions.some((group) => group.presets.includes('screen_track_prev')))
	})

	it('steps locally and fetches attached for the newly selected screen', async () => {
		const attachedCalls = []
		const self = {
			state: applyTrackPoll(createInitialState(), multiScreenPayload()),
			config: {},
			api: {
				getAttached: async (trackId) => {
					attachedCalls.push(trackId)
					return { success: true, attached: trackId === SCREEN_B }
				},
			},
			destroyed: false,
			setVariableValues() {},
			checkAllFeedbacks() {},
		}

		await TwebcastInstance.prototype.runScreenTrackStep.call(self, 'next')
		assert.equal(self.state.selectedScreenTrackId, SCREEN_B)
		assert.deepEqual(attachedCalls, [SCREEN_B])
		assert.equal(self.state.screenAttached[SCREEN_B], true)

		await TwebcastInstance.prototype.runScreenTrackStep.call(self, 'previous')
		assert.equal(self.state.selectedScreenTrackId, SCREEN_A)
		assert.deepEqual(attachedCalls, [SCREEN_B, SCREEN_A])

		const before = self.state.selectedScreenTrackId
		await TwebcastInstance.prototype.runScreenTrackStep.call(self, 'previous')
		assert.equal(self.state.selectedScreenTrackId, before)
		assert.equal(attachedCalls.length, 2)
	})
})
