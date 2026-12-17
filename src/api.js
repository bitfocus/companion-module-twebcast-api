import { REQUEST_TIMEOUT_MS, TOGGLE_BUTTONS } from './constants.js'
import { isEmptyObject } from './utils.js'

export class HttpError extends Error {
	constructor(status, statusText) {
		super(`HTTP ${status} ${statusText || ''}`.trim())
		this.name = 'HttpError'
		this.status = status
		this.statusText = statusText
	}
}

export class NetworkError extends Error {
	constructor(message) {
		super(message)
		this.name = 'NetworkError'
	}
}

export class FailedPayloadError extends Error {
	constructor(payload) {
		super('API returned an empty or unsuccessful response')
		this.name = 'FailedPayloadError'
		this.payload = payload
	}
}

export function isFailedPayload(data) {
	if (data == null || typeof data !== 'object' || Array.isArray(data)) return true
	if (isEmptyObject(data)) return true
	if (data.success === false) return true
	return false
}

export function mapErrorToStatus(error) {
	if (error instanceof HttpError) {
		if (error.status === 401 || error.status === 403) return 'authentication_failure'
		if (error.status === 404 || error.status === 410) return 'bad_config'
		return 'unknown_error'
	}
	if (error instanceof NetworkError) return 'connection_failure'
	if (error instanceof FailedPayloadError) return 'unknown_error'
	return 'unknown_error'
}

export class ApiClient {
	constructor({ baseUrl, eventId, apiKey, fetchImpl = fetch, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
		this.baseUrl = String(baseUrl || '').replace(/\/+$/, '')
		this.eventId = eventId
		this.apiKey = apiKey
		this.fetchImpl = fetchImpl
		this.timeoutMs = timeoutMs
	}

	eventPath(suffix) {
		const path = suffix.startsWith('/') ? suffix : `/${suffix}`
		return `/api/public/event/${this.eventId}${path}`
	}

	getTracks() {
		return this.send({ method: 'GET', path: this.eventPath('/navigation/get-tracks') })
	}

	getActions() {
		return this.send({ method: 'GET', path: this.eventPath('/action/get-all') })
	}

	moveNext(trackId) {
		return this.send({ method: 'PUT', path: this.eventPath(`/navigation/track/${trackId}/move-next`) })
	}

	movePrevious(trackId) {
		return this.send({ method: 'PUT', path: this.eventPath(`/navigation/track/${trackId}/move-previous`) })
	}

	gotoSlot(trackId, slot) {
		return this.send({
			method: 'PUT',
			path: this.eventPath(`/navigation/track/${trackId}/goto-slot`),
			body: { slot: Number(slot) },
		})
	}

	playToggle(trackId) {
		return this.send({ method: 'PUT', path: this.eventPath(`/navigation/track/${trackId}/play-toggle`) })
	}

	attachToggle(trackId) {
		return this.send({ method: 'PUT', path: this.eventPath(`/navigation/track/${trackId}/attach-toggle`) })
	}

	getAttached(trackId) {
		return this.send({ method: 'GET', path: this.eventPath(`/navigation/track/${trackId}/attached`) })
	}

	getToggle(button) {
		return this.send({ method: 'GET', path: this.eventPath(`/action/toggle${button}`) })
	}

	moveUp(trackId) {
		return this.send({ method: 'PUT', path: this.eventPath(`/navigation/track/${trackId}/move-up`) })
	}

	moveDown(trackId) {
		return this.send({ method: 'PUT', path: this.eventPath(`/navigation/track/${trackId}/move-down`) })
	}

	runAction(button) {
		return this.send({ method: 'PUT', path: this.eventPath(`/action/action${button}`) })
	}

	toggleButton(button) {
		return this.send({ method: 'PUT', path: this.eventPath(`/action/toggle${button}`) })
	}

	toggleEmeeting() {
		return this.send({ method: 'PUT', path: this.eventPath('/action/toggle-emeeting') })
	}

	reloadParticipants() {
		return this.send({ method: 'PUT', path: this.eventPath('/action/reload-participants') })
	}

	reloadScreens() {
		return this.send({ method: 'PUT', path: this.eventPath('/action/reload-screens') })
	}

	reloadAll() {
		return this.send({ method: 'PUT', path: this.eventPath('/action/reload-all') })
	}

	async send({ method = 'GET', path, body }) {
		const url = `${this.baseUrl}${path}`

		try {
			const response = await this.fetchImpl(url, {
				method,
				signal: AbortSignal.timeout(this.timeoutMs),
				headers: {
					Accept: 'application/json',
					'Content-Type': 'application/json',
					Authorization: `Bearer ${this.apiKey}`,
				},
				...(body !== undefined ? { body: JSON.stringify(body) } : {}),
			})

			const text = await response.text()
			let data = {}
			if (text) {
				try {
					data = JSON.parse(text)
				} catch {
					data = {}
				}
			}

			if (!response.ok) {
				throw new HttpError(response.status, response.statusText)
			}

			if (isFailedPayload(data)) {
				throw new FailedPayloadError(data)
			}

			return data
		} catch (error) {
			if (error instanceof HttpError || error instanceof FailedPayloadError) {
				throw error
			}

			const name = error?.name
			if (name === 'TimeoutError' || name === 'AbortError') {
				throw new NetworkError('Request timed out')
			}
			if (error instanceof TypeError) {
				throw new NetworkError('There is a problem with the connection')
			}
			throw new NetworkError(error?.message || 'Network error')
		}
	}
}

/** Non-fatal attach read: `{ success: false }` / missing screen → detached, never throws. */
export async function readAttachedOrDetached(api, trackId) {
	if (!api || !trackId) return false
	try {
		const payload = await api.getAttached(trackId)
		return typeof payload?.attached === 'boolean' ? payload.attached : false
	} catch {
		return false
	}
}

/** GET /action/toggle1..3 for built-in toggles missing from get-all. Failures are skipped. */
export async function readMissingBuiltinToggleStates(api, eventToggle) {
	const extra = {}
	if (!api) return extra
	const missing = TOGGLE_BUTTONS.filter(
		(button) => !Object.prototype.hasOwnProperty.call(eventToggle || {}, `toggle${button}`),
	)
	if (missing.length === 0) return extra

	const results = await Promise.all(
		missing.map(async (button) => {
			try {
				const payload = await api.getToggle(button)
				const key = `toggle${button}`
				const value = payload?.eventToggle?.[key]
				return [key, typeof value === 'boolean' ? value : !!value]
			} catch {
				return null
			}
		}),
	)

	for (const item of results) {
		if (item) extra[item[0]] = item[1]
	}
	return extra
}
