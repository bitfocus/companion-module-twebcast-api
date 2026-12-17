import { INDEXED_ACTION_COUNT, INDEXED_SLOT_COUNT, INDEXED_TOGGLE_COUNT, TOGGLE_BUTTONS } from './constants.js'
import {
	currentSlotName,
	formatActionName,
	formatToggleName,
	getIndexedActionId,
	getIndexedToggleKey,
	getMainParticipantTrack,
	getMainScreenTrack,
	getScreenTracks,
	getSelectedScreenTrackIndex,
	getSlotAtIndex,
	hasNextScreenTrack,
	hasPrevScreenTrack,
	mainScreenAttachedLabel,
	nextSlotName,
	pickMainParticipantTrack,
} from './state.js'
import { sanitizeVariableId } from './utils.js'

export function trackVariablePrefix(track, index) {
	const safeId = sanitizeVariableId(track?.id || index + 1)
	return `track_${safeId}`
}

export function buildVariableDefinitions(state) {
	const definitions = {
		event_id: { name: 'Configured event ID' },
		main_slot: { name: 'Main participant track current slot (1-based)' },
		main_slot_name: { name: 'Main participant track current slot name' },
		main_slot_count: { name: 'Main participant track slot count' },
		main_next_slot_name: { name: 'Main participant track next slot name' },
		main_participant_track_name: { name: 'Main participant track name' },
		main_participant_current_slot: { name: 'Main participant track current slot (1-based)' },
		main_participant_slot_count: { name: 'Main participant track slot count' },
		main_screen_track_name: { name: 'Main screen track name' },
		main_screen_current_slot: { name: 'Main screen track current slot (1-based)' },
		main_screen_slot_count: { name: 'Main screen track slot count' },
		main_screen_attached: { name: 'Main screen attach state (attached/detached)' },
		selected_screen_track_index: { name: 'Selected screen track index (1-based)' },
		selected_screen_track_count: { name: 'Number of screen tracks' },
		selected_screen_track_name: { name: 'Selected screen track name' },
		selected_screen_track_label: { name: 'Selected screen track button label' },
		screen_track_prev_label: { name: 'Previous screen track button label' },
		screen_track_next_label: { name: 'Next screen track button label' },
		toggle1: { name: 'Toggle 1 is on' },
		toggle2: { name: 'Toggle 2 is on' },
		toggle3: { name: 'Toggle 3 is on' },
		emeeting_running: { name: 'E-meeting is running' },
		last_result: { name: 'Last command result (ok or failed)' },
		connection: { name: 'Connection status' },
	}

	for (let index = 1; index <= INDEXED_SLOT_COUNT; index++) {
		definitions[`participant_slot_${index}_name`] = {
			name: `Main participant slot ${index} name`,
		}
		definitions[`screen_slot_${index}_name`] = { name: `Main screen slot ${index} name` }
	}

	for (let index = 1; index <= INDEXED_ACTION_COUNT; index++) {
		definitions[`action_${index}_name`] = { name: `Event action ${index} name` }
	}

	for (let index = 1; index <= INDEXED_TOGGLE_COUNT; index++) {
		definitions[`toggle_${index}_name`] = { name: `Event toggle ${index} name` }
		definitions[`toggle_${index}_state`] = { name: `Event toggle ${index} state (ON/OFF)` }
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

export function buildVariableValues(state, config = {}) {
	const main = pickMainParticipantTrack(state.tracks) || null
	const participant = getMainParticipantTrack(state)
	const screen = getMainScreenTrack(state)
	const screenIndex = getSelectedScreenTrackIndex(state)
	const screenName = screen?.name ? String(screen.name) : ''
	const values = {
		event_id: String(config.eventId ?? state.eventId ?? '').trim(),
		main_slot: main?.slot ?? '',
		main_slot_name: currentSlotName(main),
		main_slot_count: main?.slots?.length ?? 0,
		main_next_slot_name: nextSlotName(main),
		main_participant_track_name: participant?.name ?? '',
		main_participant_current_slot: participant?.slot ?? '',
		main_participant_slot_count: participant?.slots?.length ?? 0,
		main_screen_track_name: screen?.name ?? '',
		main_screen_current_slot: screen?.slot ?? '',
		main_screen_slot_count: screen?.slots?.length ?? 0,
		main_screen_attached: mainScreenAttachedLabel(state),
		selected_screen_track_index: screenIndex > 0 ? String(screenIndex) : '',
		selected_screen_track_count: String(getScreenTracks(state).length),
		selected_screen_track_name: screenName,
		selected_screen_track_label:
			screenIndex > 0 ? (screenName ? `Track ${screenIndex}\n${screenName}` : `Track ${screenIndex}`) : '',
		screen_track_prev_label: hasPrevScreenTrack(state) ? '< TRACK' : '',
		screen_track_next_label: hasNextScreenTrack(state) ? 'TRACK >' : '',
		emeeting_running: state.emeetingRunning ? 'true' : 'false',
		last_result: state.lastResult ?? '',
		connection: state.connection ?? '',
	}

	for (const button of TOGGLE_BUTTONS) {
		values[`toggle${button}`] = state.eventToggle?.[`toggle${button}`] ? 'true' : 'false'
	}

	for (let index = 1; index <= INDEXED_SLOT_COUNT; index++) {
		const participantSlot = getSlotAtIndex(participant, index)
		const screenSlot = getSlotAtIndex(screen, index)
		values[`participant_slot_${index}_name`] = participantSlot ? String(participantSlot.name ?? '') : ''
		values[`screen_slot_${index}_name`] = screenSlot ? String(screenSlot.name ?? '') : ''
	}

	for (let index = 1; index <= INDEXED_ACTION_COUNT; index++) {
		const id = getIndexedActionId(state, index)
		values[`action_${index}_name`] = id ? formatActionName(id) : ''
	}

	for (let index = 1; index <= INDEXED_TOGGLE_COUNT; index++) {
		const key = getIndexedToggleKey(state, index)
		values[`toggle_${index}_name`] = key ? formatToggleName(key) : ''
		values[`toggle_${index}_state`] = key ? (state.eventToggle?.[key] ? 'ON' : 'OFF') : ''
	}

	;(state.tracks || []).forEach((track, index) => {
		const prefix = trackVariablePrefix(track, index)
		values[`${prefix}_name`] = track.name ?? ''
		values[`${prefix}_slot`] = track.slot ?? ''
		values[`${prefix}_slot_name`] = currentSlotName(track)
	})

	return values
}
