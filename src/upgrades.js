export const UpgradeScripts = [
	function upgradeV1Config(_context, props) {
		const config = props.config ? { ...props.config } : {}
		const secrets = { ...(props.secrets || {}) }
		let changed = false

		if (config.apiUrl && !config.environment) {
			if (config.apiUrl === 'https://live.twebcast.com') {
				config.environment = 'live'
			} else if (config.apiUrl === 'https://stage.twebcast.com') {
				config.environment = 'stage'
			} else {
				config.environment = 'custom'
				config.customUrl = config.devApiUrl || config.apiUrl
			}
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
