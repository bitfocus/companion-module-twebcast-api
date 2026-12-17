import { DEFAULT_POLL_INTERVAL_MS, ENVIRONMENTS, MAX_POLL_INTERVAL_MS, MIN_POLL_INTERVAL_MS } from './constants.js'
import { clampPollInterval, trimTrailingSlash } from './utils.js'

export function getConfigFields() {
	return [
		{
			type: 'static-text',
			id: 'info',
			label: 'Information',
			width: 12,
			value: `Control a <a href="https://twebcast.com" target="_blank">Twebcast</a> event from Companion using the public REST API.<br><br>
Find the Event ID and API key in Advanced settings → API Explorer on the event dashboard.`,
		},
		{
			type: 'dropdown',
			id: 'environment',
			label: 'Environment',
			width: 6,
			default: 'live',
			disableAutoExpression: true,
			choices: [
				{ id: 'live', label: 'Live (live.twebcast.com)' },
				{ id: 'stage', label: 'Stage (stage.twebcast.com)' },
				{ id: 'custom', label: 'Custom URL' },
			],
		},
		{
			type: 'textinput',
			id: 'customUrl',
			label: 'Custom base URL',
			width: 6,
			default: '',
			tooltip: 'Used only when Environment is Custom. Example: https://live.twebcast.com',
			isVisibleExpression: `$(options:environment) === 'custom'`,
		},
		{
			type: 'textinput',
			id: 'eventId',
			label: 'Event ID',
			width: 6,
			default: '',
			minLength: 1,
			tooltip: 'Usually a 5-character event ID. Leading and trailing spaces are ignored.',
		},
		{
			type: 'secret-text',
			id: 'apiKey',
			label: 'API key',
			width: 6,
			default: '',
			minLength: 1,
			tooltip: 'Stored separately from the connection config and excluded from exports.',
		},
		{
			type: 'static-text',
			id: 'apiKeyHelp',
			label: 'About the API key',
			width: 12,
			value: `The API key covers the whole organisation (group). The same key can be used for every event that belongs to that group. Never share it in logs, screenshots, or exported Companion configs.`,
		},
		{
			type: 'number',
			id: 'pollInterval',
			label: 'Poll interval (ms)',
			width: 6,
			default: DEFAULT_POLL_INTERVAL_MS,
			min: MIN_POLL_INTERVAL_MS,
			max: MAX_POLL_INTERVAL_MS,
			step: 100,
			range: true,
			clampValues: true,
			tooltip: 'How often to refresh tracks and event buttons. Clamped to 500–10000 ms.',
		},
	]
}

export function resolveBaseUrl(config) {
	if (config?.environment === 'custom') {
		return trimTrailingSlash(config.customUrl)
	}
	if (config?.environment && ENVIRONMENTS[config.environment]) {
		return ENVIRONMENTS[config.environment]
	}
	if (config?.baseUrl) {
		return trimTrailingSlash(config.baseUrl)
	}
	return ENVIRONMENTS.live
}

export function resolvePollInterval(config) {
	if (config?.pollInterval != null && config.pollInterval !== '') {
		return clampPollInterval(config.pollInterval)
	}
	if (config?.pollIntervalSec != null && config.pollIntervalSec !== '') {
		return clampPollInterval(Number(config.pollIntervalSec) * 1000)
	}
	return clampPollInterval(DEFAULT_POLL_INTERVAL_MS)
}

export function resolveApiKey(config, secrets) {
	const fromSecrets = String(secrets?.apiKey ?? '').trim()
	if (fromSecrets) return fromSecrets
	return String(config?.apiKey ?? '').trim()
}

export function validateConnectionConfig(config, secrets) {
	const eventId = String(config?.eventId ?? '').trim()
	const apiKey = resolveApiKey(config, secrets)
	const pollInterval = resolvePollInterval(config)
	const baseUrl = resolveBaseUrl(config)

	if (!eventId) {
		return { ok: false, message: 'Event ID is required' }
	}
	if (!apiKey) {
		return { ok: false, message: 'API key is required' }
	}
	if (config?.environment === 'custom' && !baseUrl) {
		return { ok: false, message: 'Custom base URL is required' }
	}
	if (baseUrl && !/^https?:\/\//i.test(baseUrl)) {
		return { ok: false, message: 'Base URL must start with http:// or https://' }
	}

	return {
		ok: true,
		eventId,
		apiKey,
		pollInterval,
		baseUrl,
	}
}
