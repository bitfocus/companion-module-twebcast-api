import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { UpdateActions } from '../src/actions.js'
import { UpdatePresets } from '../src/presets.js'
import { applyTrackPoll, createInitialState } from '../src/state.js'

const SCREEN_ID = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
const PARTICIPANT_ID = '5e5ac4f0-5bd1-47f8-8651-10df692209f2'

function mockSelf() {
	const captured = { actions: null, presets: null, structure: null }
	const self = {
		state: applyTrackPoll(createInitialState(), {
			tracks: [
				{
					id: SCREEN_ID,
					name: 'LED wall',
					type: 'screen',
					isMain: true,
					slot: 1,
					slots: [{ id: 1, name: 1 }],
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
		}),
		getDefaultTrackId(types) {
			if (types?.includes('screen') && types.length === 1) {
				const screen = this.state.tracks.find((track) => track.type === 'screen' && track.isMain)
				return screen?.id || this.state.tracks.find((track) => track.type === 'screen')?.id || ''
			}
			return this.state.tracks.find((track) => track.type === 'participant' && track.isMain)?.id || ''
		},
		setActionDefinitions(defs) {
			captured.actions = defs
		},
		setPresetDefinitions(structure, presets) {
			captured.structure = structure
			captured.presets = presets
		},
	}
	return { self, captured }
}

describe('screen move actions', () => {
	it('offers move up/down only on the screen-track dropdown', () => {
		const { self, captured } = mockSelf()
		UpdateActions(self)

		for (const id of ['screen_move_up', 'screen_move_down', 'screen_play_toggle', 'screen_attach_toggle']) {
			const action = captured.actions[id]
			assert.ok(action, `missing action ${id}`)
			const trackField = action.options.find((option) => option.id === 'trackId')
			assert.ok(trackField)
			assert.equal(trackField.default, SCREEN_ID)
			assert.deepEqual(
				trackField.choices.map((choice) => choice.id),
				[SCREEN_ID],
			)
			assert.equal(
				trackField.choices.some((choice) => choice.id === PARTICIPANT_ID),
				false,
			)
		}

		const nextSlot = captured.actions.next_slot.options.find((option) => option.id === 'trackId')
		assert.equal(nextSlot.default, PARTICIPANT_ID)
		assert.equal(
			nextSlot.choices.some((choice) => choice.id === PARTICIPANT_ID),
			true,
		)
	})

	it('calls moveUp and moveDown on the selected screen track', async () => {
		const { self, captured } = mockSelf()
		const calls = []
		self.runTrackCommand = async (method, trackId) => {
			calls.push({ method, trackId })
		}
		UpdateActions(self)

		await captured.actions.screen_move_up.callback({ options: { trackId: SCREEN_ID } })
		await captured.actions.screen_move_down.callback({ options: { trackId: SCREEN_ID } })

		assert.deepEqual(calls, [
			{ method: 'moveUp', trackId: SCREEN_ID },
			{ method: 'moveDown', trackId: SCREEN_ID },
		])
	})
})

describe('screen move presets', () => {
	it('places move up/down presets with the other screen controls', () => {
		const { self, captured } = mockSelf()
		UpdatePresets(self)

		assert.equal(captured.presets.screen_move_up.actionId, undefined)
		assert.equal(captured.presets.screen_move_up.steps[0].down[0].actionId, 'screen_move_up')
		assert.equal(captured.presets.screen_move_up.steps[0].down[0].options.trackId, SCREEN_ID)
		assert.equal(captured.presets.screen_move_down.steps[0].down[0].actionId, 'screen_move_down')
		assert.equal(captured.presets.screen_move_down.steps[0].down[0].options.trackId, SCREEN_ID)
		assert.equal(captured.presets.screen_play_toggle.steps[0].down[0].actionId, 'screen_play_toggle')
		assert.equal(captured.presets.screen_attach_toggle.steps[0].down[0].actionId, 'screen_attach_toggle')

		const screenSection = captured.structure.find((section) => section.id === 'screen_controls')
		assert.ok(screenSection)
		const presetIds = screenSection.definitions.flatMap((group) => group.presets)
		assert.deepEqual(presetIds, [
			'screen_play_toggle',
			'screen_attach_toggle',
			'screen_move_up',
			'screen_move_down',
			'screen_track_prev',
			'screen_track_label',
			'screen_track_next',
		])
	})
})
