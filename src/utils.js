import { DEFAULT_POLL_INTERVAL_MS, MAX_POLL_INTERVAL_MS, MIN_POLL_INTERVAL_MS } from './constants.js'

const UNSAFE_VARIABLE_CHARS = /[^a-zA-Z0-9_]/g

export function sanitizeVariableId(value) {
	const sanitized = String(value ?? '').replace(UNSAFE_VARIABLE_CHARS, '_')
	return sanitized || 'unknown'
}

export function coerceSlotName(slot) {
	return String(slot?.name ?? '')
}

export function clampPollInterval(value) {
	const numeric = Number(value)
	if (!Number.isFinite(numeric)) return DEFAULT_POLL_INTERVAL_MS
	return Math.min(MAX_POLL_INTERVAL_MS, Math.max(MIN_POLL_INTERVAL_MS, Math.round(numeric)))
}

export function trimTrailingSlash(url) {
	return String(url ?? '')
		.trim()
		.replace(/\/+$/, '')
}

export function tracksSignature(tracks) {
	return JSON.stringify(
		(tracks || []).map((track) => ({
			id: track?.id ?? '',
			name: track?.name ?? '',
			type: track?.type ?? '',
			slotCount: Array.isArray(track?.slots) ? track.slots.length : 0,
		})),
	)
}

export function isEmptyObject(value) {
	return !!value && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0
}
