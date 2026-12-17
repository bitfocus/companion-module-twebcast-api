export const UpgradeScripts = [
	function upgradeV1Config(_context, props) {
		const config = props.config ? { ...props.config } : {}
		const secrets = { ...(props.secrets || {}) }
		let changed = false

		const legacyUrl = config.apiUrl || config.baseUrl
		if (legacyUrl && !config.environment) {
			if (legacyUrl === 'https://live.twebcast.com') {
				config.environment = 'live'
			} else if (legacyUrl === 'https://stage.twebcast.com') {
				config.environment = 'stage'
			} else {
				config.environment = 'custom'
				config.customUrl = config.devApiUrl || legacyUrl
			}
			changed = true
		}

		if (config.pollInterval == null && config.pollIntervalSec != null) {
			config.pollInterval = Number(config.pollIntervalSec) * 1000
			changed = true
		}

		if (config.apiKey && !secrets.apiKey) {
			secrets.apiKey = config.apiKey
			changed = true
		}

		if ('apiKey' in config || 'apiUrl' in config || 'devApiUrl' in config) {
			delete config.apiKey
			delete config.apiUrl
			delete config.devApiUrl
			changed = true
		}

		if (config.pollInterval == null) {
			config.pollInterval = 1000
			changed = true
		}

		if (!changed) {
			return {
				updatedConfig: null,
				updatedSecrets: null,
				updatedActions: [],
				updatedFeedbacks: [],
			}
		}

		return {
			updatedConfig: config,
			updatedSecrets: secrets,
			updatedActions: [],
			updatedFeedbacks: [],
		}
	},
]
