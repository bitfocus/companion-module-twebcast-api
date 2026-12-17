import { TOGGLE_BUTTONS } from './constants.js'
import { currentSlotName, nextSlotName, pickMainParticipantTrack } from './state.js'
import { sanitizeVariableId } from './utils.js'

export function trackVariablePrefix(track, index) {
	const safeId = sanitizeVariableId(track?.id || index + 1)
	return `track_${safeId}`
}

export function buildVariableDefinitions(state) {
	const definitions = {
		main_slot: { name: 'Main participant track current slot (1-based)' },
		main_slot_name: { name: 'Main participant track current slot name' },
		main_slot_count: { name: 'Main participant track slot count' },
		main_next_slot_name: { name: 'Main participant track next slot name' },
		toggle1: { name: 'Toggle 1 is on' },
		toggle2: { name: 'Toggle 2 is on' },
		toggle3: { name: 'Toggle 3 is on' },
		emeeting_running: { name: 'E-meeting is running' },
		last_result: { name: 'Last command result (ok or failed)' },
		connection: { name: 'Connection status' },
	}

	;(state.tracks || []).forEach((track, index) => {
		const prefix = trackVariablePrefix(track, index)
		const label = track.name || track.id || `Track ${index + 1}`
		definitions[`${prefix}_name`] = { name: `${label} name` }
		definitions[`${prefix}_slot`] = { name: `${label} current slot` }
		definitions[`${prefix}_slot_name`] = { name: `${label} current slot name` }
	})

	return definitions
}

export function buildVariableValues(state) {
	const main = pickMainParticipantTrack(state.tracks) || null
	const values = {
		main_slot: main?.slot ?? '',
		main_slot_name: currentSlotName(main),
		main_slot_count: main?.slots?.length ?? 0,
		main_next_slot_name: nextSlotName(main),
		emeeting_running: state.emeetingRunning ? 'true' : 'false',
		last_result: state.lastResult ?? '',
		connection: state.connection ?? '',
	}

	for (const button of TOGGLE_BUTTONS) {
		values[`toggle${button}`] = state.eventToggle?.[`toggle${button}`] ? 'true' : 'false'
	}

	;(state.tracks || []).forEach((track, index) => {
		const prefix = trackVariablePrefix(track, index)
		values[`${prefix}_name`] = track.name ?? ''
		values[`${prefix}_slot`] = track.slot ?? ''
		values[`${prefix}_slot_name`] = currentSlotName(track)
	})

	return values
}
