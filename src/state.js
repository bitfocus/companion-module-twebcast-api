import { ACTION_BUTTONS, INDEX_OPTION_MAX, TOGGLE_BUTTONS } from './constants.js'
import { coerceSlotName } from './utils.js'

export function createInitialState() {
	return {
		tracks: [],
		mainTrackId: null,
		eventAction: [],
		eventToggle: {},
		emeetingRunning: false,
		lastResult: '',
		connection: 'disconnected',
		eventId: '',
		screenAttached: {},
		actionOkFlash: {},
		selectedScreenTrackId: null,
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

/**
 * Main participant track for indexed templates: participant+isMain, then first participant, else null.
 * Does not fall back to a screen track.
 */
export function getMainParticipantTrack(state) {
	const list = Array.isArray(state?.tracks) ? state.tracks : []
	return (
		list.find((track) => track.type === 'participant' && track.isMain) ||
		list.find((track) => track.type === 'participant') ||
		null
	)
}

/** All screen tracks in server order. */
export function getScreenTracks(state) {
	return (Array.isArray(state?.tracks) ? state.tracks : []).filter((track) => track.type === 'screen')
}

export function pickDefaultScreenTrack(tracks) {
	const screens = (Array.isArray(tracks) ? tracks : []).filter((track) => track.type === 'screen')
	return screens.find((track) => track.isMain) || screens[0] || null
}

/**
 * Currently selected screen track, falling back to screen+isMain then the first screen.
 */
export function getSelectedScreenTrack(state) {
	const screens = getScreenTracks(state)
	if (screens.length === 0) return null
	if (state?.selectedScreenTrackId) {
		const match = screens.find((track) => track.id === state.selectedScreenTrackId)
		if (match) return match
	}
	return pickDefaultScreenTrack(screens)
}

/**
 * Indexed/template screen track: the currently selected screen, with the same fallback as getSelectedScreenTrack.
 */
export function getMainScreenTrack(state) {
	return getSelectedScreenTrack(state)
}

/** 1-based index of the selected screen track, or 0 if none. */
export function getSelectedScreenTrackIndex(state) {
	const screens = getScreenTracks(state)
	const selected = getSelectedScreenTrack(state)
	if (!selected) return 0
	const index = screens.findIndex((track) => track.id === selected.id)
	return index >= 0 ? index + 1 : 0
}

export function hasPrevScreenTrack(state) {
	return getSelectedScreenTrackIndex(state) > 1
}

export function hasNextScreenTrack(state) {
	const index = getSelectedScreenTrackIndex(state)
	return index >= 1 && index < getScreenTracks(state).length
}

/** Step to the previous/next screen track. Non-wrapping; no-op at the ends. */
export function stepSelectedScreenTrack(state, direction) {
	const screens = getScreenTracks(state)
	const index = getSelectedScreenTrackIndex(state)
	if (index < 1) return state
	const nextIndex = direction === 'previous' ? index - 2 : index
	if (nextIndex < 0 || nextIndex >= screens.length) return state
	return { ...state, selectedScreenTrackId: screens[nextIndex].id }
}

export function parseIndex(value, max = INDEX_OPTION_MAX) {
	const numeric = Number(value)
	if (!Number.isInteger(numeric) || numeric < 1 || numeric > max) return null
	return numeric
}

/** 1-based slot lookup on a track. */
export function getSlotAtIndex(track, index) {
	const parsed = parseIndex(index)
	if (!track || !parsed) return null
	return Array.isArray(track.slots) ? track.slots[parsed - 1] || null : null
}

export function isSlotIndexActive(track, index) {
	const slot = getSlotAtIndex(track, index)
	if (!slot || track?.slot == null) return false
	return String(track.slot) === String(slot.id) || String(track.slot) === String(index)
}

export function actionKey(index) {
	return `action${index}`
}

export function toggleKey(index) {
	return `toggle${index}`
}

export function getIndexedActionId(state, index) {
	const parsed = parseIndex(index, INDEX_OPTION_MAX)
	if (!parsed) return null
	const exact = actionKey(parsed)
	if ((state.eventAction || []).includes(exact)) return exact
	return null
}

export function getIndexedToggleKey(state, index) {
	const parsed = parseIndex(index, INDEX_OPTION_MAX)
	if (!parsed) return null
	const key = toggleKey(parsed)
	if (state.eventToggle && Object.prototype.hasOwnProperty.call(state.eventToggle, key)) return key
	return null
}

export function formatActionName(id) {
	const match = /^action(\d+)$/i.exec(String(id || ''))
	return match ? `Action ${match[1]}` : String(id || '')
}

export function formatToggleName(id) {
	const match = /^toggle(\d+)$/i.exec(String(id || ''))
	return match ? `Toggle ${match[1]}` : String(id || '')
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
	const screens = tracks.filter((track) => track.type === 'screen')
	const stillSelected = screens.some((track) => track.id === state.selectedScreenTrackId)
	const fallback = pickDefaultScreenTrack(screens)
	return {
		...state,
		tracks,
		mainTrackId: main?.id || null,
		selectedScreenTrackId: stillSelected ? state.selectedScreenTrackId : fallback?.id || null,
	}
}

export function applyActionPoll(state, payload) {
	const eventAction = Array.isArray(payload?.eventAction) ? payload.eventAction.map(String) : []
	const eventToggle = {}
	const rawToggles = payload?.eventToggle && typeof payload.eventToggle === 'object' ? payload.eventToggle : {}
	for (const [key, value] of Object.entries(rawToggles)) {
		eventToggle[key] = !!value
	}
	return {
		...state,
		eventAction,
		eventToggle,
		emeetingRunning: !!payload?.emeeting?.running,
	}
}

export function applyCommandResult(state, payload, targetTrackId) {
	let next = { ...state, lastResult: payload && payload.success === false ? 'failed' : 'ok' }

	if (payload?.slot != null && targetTrackId) {
		next = {
			...next,
			tracks: state.tracks.map((track) => (track.id === targetTrackId ? { ...track, slot: payload.slot } : track)),
		}
	}

	if (payload?.eventToggle) {
		next = mergeEventToggles(next, payload.eventToggle)
	}

	if (payload?.emeeting && typeof payload.emeeting.running === 'boolean') {
		next = { ...next, emeetingRunning: payload.emeeting.running }
	}

	return next
}

export function applyScreenAttached(state, trackId, attached) {
	if (!trackId) return state
	return {
		...state,
		screenAttached: {
			...(state.screenAttached || {}),
			[trackId]: attached === true,
		},
	}
}

export function mergeEventToggles(state, extra) {
	if (!extra || typeof extra !== 'object') return state
	const entries = Object.entries(extra)
	if (entries.length === 0) return state
	return {
		...state,
		eventToggle: {
			...(state.eventToggle || {}),
			...Object.fromEntries(entries.map(([key, value]) => [key, !!value])),
		},
	}
}

export function isScreenAttached(state, trackId) {
	return !!(trackId && state.screenAttached?.[trackId] === true)
}

export function isMainScreenAttached(state) {
	const screen = getMainScreenTrack(state)
	return !!(screen && isScreenAttached(state, screen.id))
}

export function mainScreenAttachedLabel(state) {
	const screen = getMainScreenTrack(state)
	if (!screen) return ''
	const value = state.screenAttached?.[screen.id]
	if (value === true) return 'attached'
	if (value === false) return 'detached'
	return ''
}

export function setActionOkFlash(state, index, on) {
	const parsed = parseIndex(index)
	if (!parsed) return state
	const actionOkFlash = { ...(state.actionOkFlash || {}) }
	if (on) actionOkFlash[parsed] = true
	else delete actionOkFlash[parsed]
	return { ...state, actionOkFlash }
}

export function isActionOkFlashing(state, index) {
	const parsed = parseIndex(index)
	return !!(parsed && state.actionOkFlash?.[parsed])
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
