import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
	ApiClient,
	FailedPayloadError,
	HttpError,
	isFailedPayload,
	mapErrorToStatus,
	NetworkError,
} from '../src/api.js'

function jsonResponse(status, body, statusText = 'OK') {
	return {
		ok: status >= 200 && status < 300,
		status,
		statusText,
		text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
	}
}

describe('isFailedPayload', () => {
	it('treats empty objects and success:false as failure', () => {
		assert.equal(isFailedPayload({}), true)
		assert.equal(isFailedPayload({ success: false }), true)
		assert.equal(isFailedPayload(null), true)
		assert.equal(isFailedPayload([]), true)
	})

	it('accepts successful API payloads without a success field', () => {
		assert.equal(isFailedPayload({ tracks: [] }), false)
		assert.equal(isFailedPayload({ success: true }), false)
		assert.equal(isFailedPayload({ eventToggle: { toggle1: true } }), false)
	})
})

describe('mapErrorToStatus', () => {
	it('maps HTTP 403 to authentication_failure', () => {
		assert.equal(mapErrorToStatus(new HttpError(403, 'Forbidden')), 'authentication_failure')
	})

	it('maps HTTP 404 and 410 to bad_config', () => {
		assert.equal(mapErrorToStatus(new HttpError(404, 'Not Found')), 'bad_config')
		assert.equal(mapErrorToStatus(new HttpError(410, 'Gone')), 'bad_config')
	})

	it('maps network errors to connection_failure', () => {
		assert.equal(mapErrorToStatus(new NetworkError('timeout')), 'connection_failure')
	})

	it('maps empty HTTP 200 payloads to unknown_error without treating them as OK', () => {
		assert.equal(mapErrorToStatus(new FailedPayloadError({})), 'unknown_error')
	})
})

describe('ApiClient', () => {
	it('sends Bearer auth and never includes the API key in thrown messages', async () => {
		let captured
		const client = new ApiClient({
			baseUrl: 'https://stage.twebcast.com',
			eventId: 'abc12',
			apiKey: 'super-secret-key',
			fetchImpl: async (url, options) => {
				captured = { url, options }
				return jsonResponse(200, { tracks: [] })
			},
		})

		await client.getTracks()
		assert.equal(captured.url, 'https://stage.twebcast.com/api/public/event/abc12/navigation/get-tracks')
		assert.equal(captured.options.headers.Authorization, 'Bearer super-secret-key')
		assert.equal(captured.options.method, 'GET')
	})

	it('throws HttpError on 403', async () => {
		const client = new ApiClient({
			baseUrl: 'https://stage.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async () => jsonResponse(403, { success: false }, 'Forbidden'),
		})

		await assert.rejects(
			() => client.getTracks(),
			(error) => {
				assert.equal(error instanceof HttpError, true)
				assert.equal(error.status, 403)
				assert.equal(error.message.includes('key'), false)
				return true
			},
		)
	})

	it('throws HttpError on 404 and 410', async () => {
		for (const status of [404, 410]) {
			const client = new ApiClient({
				baseUrl: 'https://stage.twebcast.com',
				eventId: 'abc12',
				apiKey: 'key',
				fetchImpl: async () => jsonResponse(status, { success: false }, 'Error'),
			})
			await assert.rejects(
				() => client.getTracks(),
				(error) => error instanceof HttpError && error.status === status,
			)
		}
	})

	it('throws FailedPayloadError on HTTP 200 {} and { success: false }', async () => {
		const emptyClient = new ApiClient({
			baseUrl: 'https://stage.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async () => jsonResponse(200, {}),
		})
		await assert.rejects(
			() => emptyClient.getTracks(),
			(error) => error instanceof FailedPayloadError,
		)

		const failClient = new ApiClient({
			baseUrl: 'https://stage.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async () => jsonResponse(200, { success: false }),
		})
		await assert.rejects(
			() => failClient.moveNext('track-1'),
			(error) => error instanceof FailedPayloadError,
		)
	})

	it('throws NetworkError on fetch TypeError', async () => {
		const client = new ApiClient({
			baseUrl: 'https://stage.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async () => {
				throw new TypeError('fetch failed')
			},
		})
		await assert.rejects(
			() => client.getTracks(),
			(error) => error instanceof NetworkError,
		)
	})

	it('sends screen move-up and move-down as PUT with no body', async () => {
		const calls = []
		const client = new ApiClient({
			baseUrl: 'https://live.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async (url, options) => {
				calls.push({ url, options })
				return jsonResponse(200, { success: true })
			},
		})

		const trackId = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
		await client.moveUp(trackId)
		await client.moveDown(trackId)

		assert.equal(calls[0].url, `https://live.twebcast.com/api/public/event/abc12/navigation/track/${trackId}/move-up`)
		assert.equal(calls[0].options.method, 'PUT')
		assert.equal(calls[0].options.body, undefined)
		assert.equal(calls[1].url, `https://live.twebcast.com/api/public/event/abc12/navigation/track/${trackId}/move-down`)
		assert.equal(calls[1].options.method, 'PUT')
		assert.equal(calls[1].options.body, undefined)
	})

	it('sends goto-slot with a numeric slot body', async () => {
		let captured
		const client = new ApiClient({
			baseUrl: 'https://live.twebcast.com',
			eventId: 'abc12',
			apiKey: 'key',
			fetchImpl: async (url, options) => {
				captured = { url, options }
				return jsonResponse(200, { success: true, slot: 3 })
			},
		})

		const result = await client.gotoSlot('5e5ac4f0-5bd1-47f8-8651-10df692209f2', '3')
		assert.equal(
			captured.url,
			'https://live.twebcast.com/api/public/event/abc12/navigation/track/5e5ac4f0-5bd1-47f8-8651-10df692209f2/goto-slot',
		)
		assert.equal(captured.options.method, 'PUT')
		assert.deepEqual(JSON.parse(captured.options.body), { slot: 3 })
		assert.equal(result.slot, 3)
	})
})
