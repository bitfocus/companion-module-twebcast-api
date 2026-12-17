import { ACTION_BUTTONS, TOGGLE_BUTTONS } from './constants.js'
import { coerceSlotName } from './utils.js'

export function createInitialState() {
	return {
		tracks: [],
		mainTrackId: null,
		eventAction: [],
		eventToggle: {
			toggle1: false,
			toggle2: false,
			toggle3: false,
		},
		emeetingRunning: false,
		lastResult: '',
		connection: 'disconnected',
	}
}

export function normalizeTrack(raw) {
	const slots = Array.isArray(raw?.slots)
		? raw.slots.map((slot, index) => ({
				id: slot?.id ?? index + 1,
				name: coerceSlotName(slot),
			}))
		: []

	return {
		id: String(raw?.id ?? ''),
		name: String(raw?.name ?? ''),
		type: String(raw?.type ?? ''),
		isMain: !!raw?.isMain,
		slot: raw?.slot,
		slots,
	}
}

export function normalizeTracks(rawTracks) {
	if (!Array.isArray(rawTracks)) return []
	return rawTracks.map(normalizeTrack).filter((track) => track.id)
}

/**
 * Both screen and participant tracks can have isMain: true.
 * The default main *participant* track is type === 'participant' && isMain,
 * then the first participant track, then the first track.
 */
export function pickMainParticipantTrack(tracks) {
	const list = Array.isArray(tracks) ? tracks : []
	return (
		list.find((track) => track.type === 'participant' && track.isMain) ||
		list.find((track) => track.type === 'participant') ||
		list[0] ||
		null
	)
}

export function findTrack(tracks, trackId) {
	if (!trackId) return null
	return (tracks || []).find((track) => track.id === trackId) || null
}

export function findSlot(track, slotValue) {
	if (!track || !Array.isArray(track.slots)) return null
	const wanted = String(slotValue)
	return (
		track.slots.find((slot) => String(slot.id) === wanted) ||
		track.slots.find((slot) => String(slot.name) === wanted) ||
		null
	)
}

export function currentSlotIndex(track) {
	if (!track) return -1
	const current = findSlot(track, track.slot)
	if (!current) return -1
	return track.slots.findIndex((slot) => String(slot.id) === String(current.id))
}

export function currentSlotName(track) {
	const slot = findSlot(track, track?.slot)
	return slot ? coerceSlotName(slot) : String(track?.slot ?? '')
}

export function nextSlotName(track) {
	const index = currentSlotIndex(track)
	if (index < 0 || !track?.slots?.[index + 1]) return ''
	return coerceSlotName(track.slots[index + 1])
}

export function applyTrackPoll(state, payload) {
	const tracks = normalizeTracks(payload?.tracks)
	const main = pickMainParticipantTrack(tracks)
	return {
		...state,
		tracks,
		mainTrackId: main?.id || null,
	}
}

export function applyActionPoll(state, payload) {
	const eventAction = Array.isArray(payload?.eventAction) ? payload.eventAction.map(String) : []
	const eventToggle = { ...state.eventToggle }
	for (const button of TOGGLE_BUTTONS) {
		const key = `toggle${button}`
		eventToggle[key] = !!payload?.eventToggle?.[key]
	}
	return {
		...state,
		eventAction,
		eventToggle,
		emeetingRunning: !!payload?.emeeting?.running,
	}
}

export function applyCommandResult(state, payload) {
	let next = { ...state, lastResult: payload && payload.success === false ? 'failed' : 'ok' }

	if (payload?.slot != null && state.mainTrackId) {
		next = {
			...next,
			tracks: state.tracks.map((track) => (track.id === state.mainTrackId ? { ...track, slot: payload.slot } : track)),
		}
	}

	if (payload?.eventToggle) {
		next = {
			...next,
			eventToggle: {
				...next.eventToggle,
				...Object.fromEntries(Object.entries(payload.eventToggle).map(([key, value]) => [key, !!value])),
			},
		}
	}

	if (payload?.emeeting && typeof payload.emeeting.running === 'boolean') {
		next = { ...next, emeetingRunning: payload.emeeting.running }
	}

	return next
}

export function isActionConfigured(state, button) {
	return (state.eventAction || []).includes(`action${button}`)
}

export function isToggleOn(state, button) {
	return !!state.eventToggle?.[`toggle${button}`]
}

export function isTrackOnSlot(state, trackId, slot) {
	const track = findTrack(state.tracks, trackId || state.mainTrackId)
	if (!track) return false
	return String(track.slot) === String(slot)
}

export function placeholderChoices(label = 'Waiting for tracks…') {
	return [{ id: '', label }]
}

export function trackChoices(tracks, { types, emptyLabel } = {}) {
	const filtered = (tracks || []).filter((track) => !types || types.includes(track.type))
	if (filtered.length === 0) return placeholderChoices(emptyLabel)
	return filtered.map((track) => ({
		id: track.id,
		label: `${track.name || track.id}${track.type ? ` (${track.type})` : ''}${track.isMain ? ' [main]' : ''}`,
	}))
}

export { ACTION_BUTTONS, TOGGLE_BUTTONS }
