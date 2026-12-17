import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { applyActionPoll, applyTrackPoll, createInitialState } from '../src/state.js'
import { buildVariableDefinitions, buildVariableValues, trackVariablePrefix } from '../src/variables.js'

const VARIABLE_ID = /^[a-zA-Z0-9_]+$/

const liveTracks = {
	tracks: [
		{
			id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
			name: 'LED wall',
			type: 'screen',
			isMain: true,
			slot: 1,
			slots: [{ id: 1, name: 1 }],
		},
		{
			id: '5e5ac4f0-5bd1-47f8-8651-10df692209f2',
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
}

describe('variable generation', () => {
	it('emits only Companion-safe variable IDs and main-track values from the participant track', () => {
		let state = applyTrackPoll(createInitialState(), liveTracks)
		state = applyActionPoll(state, {
			eventAction: ['action1'],
			eventToggle: { toggle1: true },
			emeeting: { running: false },
		})
		state = { ...state, lastResult: 'ok', connection: 'ok' }

		const definitions = buildVariableDefinitions(state)
		const values = buildVariableValues(state)

		for (const id of Object.keys(definitions)) {
			assert.match(id, VARIABLE_ID, `unsafe variable id: ${id}`)
			assert.equal(typeof definitions[id].name, 'string')
		}

		assert.equal(values.main_slot, 2)
		assert.equal(values.main_slot_name, 'Welcome')
		assert.equal(values.main_slot_count, 3)
		assert.equal(values.main_next_slot_name, 'Q&A')
		assert.equal(values.toggle1, 'true')
		assert.equal(values.toggle2, 'false')
		assert.equal(values.emeeting_running, 'false')
		assert.equal(values.last_result, 'ok')
		assert.equal(values.connection, 'ok')

		const participantPrefix = trackVariablePrefix(state.tracks[1], 1)
		assert.equal(participantPrefix, 'track_5e5ac4f0_5bd1_47f8_8651_10df692209f2')
		assert.equal(values[`${participantPrefix}_name`], 'Participants')
		assert.equal(values[`${participantPrefix}_slot`], 2)
		assert.equal(values[`${participantPrefix}_slot_name`], 'Welcome')
	})
})
