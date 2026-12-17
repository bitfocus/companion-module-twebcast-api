export const ENVIRONMENTS = {
	live: 'https://live.twebcast.com',
	stage: 'https://stage.twebcast.com',
}

export const DEFAULT_POLL_INTERVAL_MS = 1000
export const MIN_POLL_INTERVAL_MS = 500
export const MAX_POLL_INTERVAL_MS = 10000
export const REQUEST_TIMEOUT_MS = 5000

export const LAST_RESULT = {
	ok: 'ok',
	failed: 'failed',
}

export const CONNECTION = {
	ok: 'ok',
	connecting: 'connecting',
	disconnected: 'disconnected',
	connectionFailure: 'connection_failure',
	badConfig: 'bad_config',
	authenticationFailure: 'authentication_failure',
	unknownError: 'unknown_error',
}

export const ACTION_BUTTONS = [1, 2, 3]
export const TOGGLE_BUTTONS = [1, 2, 3]
/** Built-in Twebcast action/toggle endpoints (`action1..3`, `toggle1..3`) always exist. */
export const BUILTIN_EVENT_BUTTON_COUNT = 3
/** Brief green confirmation on action buttons after HTTP 200 `{ success: true }`. */
export const ACTION_OK_FLASH_MS = 1500

/** Fixed ranges so imported Stream Deck configs never break when an event has fewer slots/buttons. */
export const INDEXED_SLOT_COUNT = 26
export const INDEXED_ACTION_COUNT = 7
export const INDEXED_TOGGLE_COUNT = 7
export const INDEX_OPTION_MIN = 1
export const INDEX_OPTION_MAX = 30
