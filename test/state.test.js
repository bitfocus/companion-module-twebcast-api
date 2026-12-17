import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
	applyActionPoll,
	applyCommandResult,
	applyTrackPoll,
	createInitialState,
	currentSlotName,
	isActionConfigured,
	isToggleOn,
	isTrackOnSlot,
	nextSlotName,
	normalizeTracks,
	pickMainParticipantTrack,
} from '../src/state.js'
import { coerceSlotName, sanitizeVariableId } from '../src/utils.js'

const liveTracks = {
	tracks: [
		{
			id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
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

describe('sanitizeVariableId', () => {
	it('strips hyphens from UUIDs so Companion 5.1 variable IDs stay [a-zA-Z0-9_]', () => {
		const id = sanitizeVariableId('5e5ac4f0-5bd1-47f8-8651-10df692209f2')
		assert.equal(id, '5e5ac4f0_5bd1_47f8_8651_10df692209f2')
		assert.match(id, /^[a-zA-Z0-9_]+$/)
	})
})

describe('coerceSlotName', () => {
	it('stringifies numeric slot names cleanly', () => {
		assert.equal(coerceSlotName({ name: 1 }), '1')
		assert.equal(coerceSlotName({ name: 'Welcome' }), 'Welcome')
		assert.equal(coerceSlotName({}), '')
		assert.equal(coerceSlotName(null), '')
	})
})

describe('pickMainParticipantTrack', () => {
	it('prefers type participant && isMain even when a screen track is also isMain', () => {
		const tracks = normalizeTracks(liveTracks.tracks)
		const main = pickMainParticipantTrack(tracks)
		assert.equal(main.id, '5e5ac4f0-5bd1-47f8-8651-10df692209f2')
		assert.equal(main.type, 'participant')
		assert.equal(main.isMain, true)
	})

	it('falls back to the first participant track, then the first track', () => {
		const participantOnly = pickMainParticipantTrack(
			normalizeTracks([
				{ id: 's1', type: 'screen', isMain: true, name: 'Screen', slots: [] },
				{ id: 'p1', type: 'participant', isMain: false, name: 'Room A', slots: [] },
			]),
		)
		assert.equal(participantOnly.id, 'p1')

		const screenOnly = pickMainParticipantTrack(
			normalizeTracks([{ id: 's1', type: 'screen', isMain: true, name: 'Screen', slots: [] }]),
		)
		assert.equal(screenOnly.id, 's1')
	})
})

describe('applyTrackPoll', () => {
	it('normalizes numeric slot names and selects the main participant track', () => {
		const state = applyTrackPoll(createInitialState(), liveTracks)
		assert.equal(state.mainTrackId, '5e5ac4f0-5bd1-47f8-8651-10df692209f2')
		assert.equal(state.tracks[0].slots[0].name, '1')
		assert.equal(currentSlotName(state.tracks[1]), 'Welcome')
		assert.equal(nextSlotName(state.tracks[1]), 'Q&A')
		assert.equal(isTrackOnSlot(state, state.mainTrackId, 2), true)
		assert.equal(isTrackOnSlot(state, state.mainTrackId, 1), false)
	})
})

describe('applyCommandResult', () => {
	it('writes payload.slot onto the targeted track only', () => {
		const state = applyTrackPoll(createInitialState(), liveTracks)
		const next = applyCommandResult(state, { success: true, slot: 2 }, 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa')
		assert.equal(next.tracks[0].slot, 2)
		assert.equal(next.tracks[1].slot, 2)
	})
})

describe('applyActionPoll', () => {
	it('parses configured actions, toggles, and e-meeting', () => {
		const state = applyActionPoll(createInitialState(), {
			eventAction: ['action1', 'action3'],
			eventToggle: { toggle1: true, toggle2: false },
			emeeting: { running: true },
		})
		assert.equal(isActionConfigured(state, 1), true)
		assert.equal(isActionConfigured(state, 2), false)
		assert.equal(isToggleOn(state, 1), true)
		assert.equal(isToggleOn(state, 2), false)
		assert.equal(isToggleOn(state, 3), false)
		assert.equal(state.emeetingRunning, true)
	})
})
