import { InstanceBase, InstanceStatus } from '@companion-module/base'
import { UpdateActions } from './actions.js'
import { ApiClient, FailedPayloadError, mapErrorToStatus, readAttachedOrDetached } from './api.js'
import { getConfigFields, validateConnectionConfig } from './config.js'
import { ACTION_OK_FLASH_MS, CONNECTION, LAST_RESULT } from './constants.js'
import { UpdateFeedbacks } from './feedbacks.js'
import { UpdatePresets } from './presets.js'
import {
	applyActionPoll,
	applyCommandResult,
	applyScreenAttached,
	applyTrackPoll,
	createInitialState,
	getIndexedActionId,
	getIndexedToggleKey,
	getMainParticipantTrack,
	getMainScreenTrack,
	getSelectedScreenTrack,
	getSlotAtIndex,
	parseIndex,
	stepSelectedScreenTrack,
	pickMainParticipantTrack,
	setActionOkFlash,
} from './state.js'
import { UpgradeScripts } from './upgrades.js'
import { tracksSignature } from './utils.js'
import { buildVariableDefinitions, buildVariableValues } from './variables.js'

export { UpgradeScripts }

export default class TwebcastInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.config = {}
		this.secrets = {}
		this.state = createInitialState()
		this.api = null
		this.pollTimer = null
		this.pollInFlight = false
		this.destroyed = false
		this.lastTracksSignature = ''
		this.actionFlashTimers = Object.create(null)
	}

	async init(config, _isFirstInit, secrets) {
		this.destroyed = false
		await this.applyConfig(config, secrets)
	}

	async configUpdated(config, secrets) {
		await this.applyConfig(config, secrets)
	}

	async destroy() {
		this.destroyed = true
		this.stopPolling()
		clearActionFlashTimers(this)
		this.api = null
		this.log('debug', 'Twebcast module destroyed')
	}

	getConfigFields() {
		return getConfigFields()
	}

	async applyConfig(config, secrets) {
		this.config = config || {}
		this.secrets = secrets || {}
		this.stopPolling()

		const validation = validateConnectionConfig(this.config, this.secrets)
		this.state = { ...this.state, eventId: String(this.config.eventId ?? '').trim() }
		if (!validation.ok) {
			this.api = null
			this.setConnectionStatus(InstanceStatus.BadConfig, validation.message)
			this.publishDefinitions(true)
			return
		}

		this.api = new ApiClient({
			baseUrl: validation.baseUrl,
			eventId: validation.eventId,
			apiKey: validation.apiKey,
		})
		this.pollInterval = validation.pollInterval

		this.state = { ...this.state, eventId: validation.eventId }
		this.setConnectionStatus(InstanceStatus.Connecting, 'Waiting for first poll')
		this.publishDefinitions(true)
		this.log('info', `Connecting to ${validation.baseUrl} for event ${validation.eventId}`)
		await this.pollNow()
		this.startPolling()
	}

	startPolling() {
		this.stopPolling()
		this.pollTimer = setInterval(() => {
			void this.pollNow()
		}, this.pollInterval)
	}

	stopPolling() {
		if (this.pollTimer) {
			clearInterval(this.pollTimer)
			this.pollTimer = null
		}
	}

	getDefaultTrackId(types) {
		if (types?.includes('screen') && types.length === 1) {
			const screen = (this.state.tracks || []).find((track) => track.type === 'screen' && track.isMain)
			return screen?.id || (this.state.tracks || []).find((track) => track.type === 'screen')?.id || ''
		}
		return pickMainParticipantTrack(this.state.tracks)?.id || ''
	}

	publishDefinitions(force = false) {
		const signature = tracksSignature(this.state.tracks)
		const tracksChanged = force || signature !== this.lastTracksSignature
		this.lastTracksSignature = signature

		if (tracksChanged) {
			this.setVariableDefinitions(buildVariableDefinitions(this.state))
			UpdateActions(this)
			UpdateFeedbacks(this)
			UpdatePresets(this)
		}

		this.setVariableValues(buildVariableValues(this.state, this.config))
		this.checkAllFeedbacks()
	}

	setConnectionStatus(status, message) {
		this.state = { ...this.state, connection: status }
		this.updateStatus(status, message ?? null)
		this.setVariableValues({ connection: status })
	}

	recordCommandFailure(message) {
		this.state = { ...this.state, lastResult: LAST_RESULT.failed }
		this.setVariableValues({ last_result: LAST_RESULT.failed })
		this.checkFeedbacks('last_command_ok', 'last_command_failed')
		if (message) this.log('warn', message)
	}

	recordCommandSuccess(payload, targetTrackId) {
		this.state = applyCommandResult(this.state, payload || { success: true }, targetTrackId)
		this.setVariableValues(buildVariableValues(this.state, this.config))
		this.checkAllFeedbacks()
	}

	async pollNow() {
		if (this.destroyed || !this.api || this.pollInFlight) return

		this.pollInFlight = true
		try {
			const [tracksPayload, actionsPayload] = await Promise.all([this.api.getTracks(), this.api.getActions()])
			if (this.destroyed) return

			this.state = applyActionPoll(applyTrackPoll(this.state, tracksPayload), actionsPayload)

			const selectedScreen = getSelectedScreenTrack(this.state)
			if (selectedScreen?.id) {
				const attached = await readAttachedOrDetached(this.api, selectedScreen.id)
				if (this.destroyed) return
				this.state = applyScreenAttached(this.state, selectedScreen.id, attached)
			}

			this.setConnectionStatus(InstanceStatus.Ok)
			this.publishDefinitions()
		} catch (error) {
			if (this.destroyed) return
			this.handlePollError(error)
		} finally {
			this.pollInFlight = false
		}
	}

	handlePollError(error) {
		const status = mapErrorToStatus(error)
		const mapped =
			status === CONNECTION.authenticationFailure
				? InstanceStatus.AuthenticationFailure
				: status === CONNECTION.badConfig
					? InstanceStatus.BadConfig
					: status === CONNECTION.connectionFailure
						? InstanceStatus.ConnectionFailure
						: InstanceStatus.UnknownError

		this.setConnectionStatus(mapped, error.message)
		this.log('error', `Poll failed: ${error.message}`)
	}

	resolveTrackId(trackId) {
		return trackId || this.getDefaultTrackId()
	}

	async runTrackCommand(method, trackId, extra) {
		const resolved = this.resolveTrackId(trackId)
		if (!resolved) {
			this.recordCommandFailure('No track selected')
			return
		}
		if (!this.api) {
			this.recordCommandFailure('Not connected')
			return
		}

		try {
			const payload = extra === undefined ? await this.api[method](resolved) : await this.api[method](resolved, extra)
			this.recordCommandSuccess(payload, resolved)
			if (method === 'attachToggle' && typeof payload?.attached === 'boolean') {
				this.state = applyScreenAttached(this.state, resolved, payload.attached)
				this.setVariableValues(buildVariableValues(this.state, this.config))
				this.checkAllFeedbacks()
			}
			void this.pollNow()
		} catch (error) {
			this.handleCommandError(error)
		}
	}

	async runApiCommand(method, arg) {
		if (!this.api) {
			this.recordCommandFailure('Not connected')
			return
		}

		try {
			const payload = arg === undefined ? await this.api[method]() : await this.api[method](arg)
			this.recordCommandSuccess(payload)
			if (method === 'runAction' && payload?.success === true) {
				startActionOkFlash(this, arg)
			}
			void this.pollNow()
		} catch (error) {
			this.handleCommandError(error)
		}
	}

	handleCommandError(error) {
		this.recordCommandFailure(error.message)

		if (error instanceof FailedPayloadError) {
			return
		}

		const status = mapErrorToStatus(error)
		if (status === CONNECTION.authenticationFailure) {
			this.setConnectionStatus(InstanceStatus.AuthenticationFailure, error.message)
		} else if (status === CONNECTION.badConfig) {
			this.setConnectionStatus(InstanceStatus.BadConfig, error.message)
		} else if (status === CONNECTION.connectionFailure && this.state.connection !== InstanceStatus.Ok) {
			this.setConnectionStatus(InstanceStatus.ConnectionFailure, error.message)
		}
	}

	warnNoOp(message) {
		this.log('warn', message)
	}

	resolveIndexedTrack(kind) {
		return kind === 'screen' ? getMainScreenTrack(this.state) : getMainParticipantTrack(this.state)
	}

	async runIndexedTrackCommand(kind, method, extra) {
		const track = this.resolveIndexedTrack(kind)
		if (!track) {
			this.warnNoOp(`No main ${kind} track is available`)
			return
		}
		await this.runTrackCommand(method, track.id, extra)
	}

	async runIndexedGoto(kind, index) {
		const parsed = parseIndex(index)
		if (!parsed) {
			this.warnNoOp(`Invalid slot index: ${index}`)
			return
		}
		const track = this.resolveIndexedTrack(kind)
		if (!track) {
			this.warnNoOp(`No main ${kind} track is available`)
			return
		}
		const slot = getSlotAtIndex(track, parsed)
		if (!slot) {
			this.warnNoOp(`Main ${kind} track has no slot ${parsed}`)
			return
		}
		await this.runTrackCommand('gotoSlot', track.id, Number(slot.id))
	}

	async runIndexedEventAction(index) {
		const parsed = parseIndex(index)
		if (!parsed) {
			this.warnNoOp(`Invalid action index: ${index}`)
			return
		}
		const actionId = getIndexedActionId(this.state, parsed)
		if (!actionId) {
			this.warnNoOp(`Event action ${parsed} is not configured`)
			return
		}
		await this.runApiCommand('runAction', parsed)
	}

	async runIndexedEventToggle(index, mode = 'toggle') {
		const parsed = parseIndex(index)
		if (!parsed) {
			this.warnNoOp(`Invalid toggle index: ${index}`)
			return
		}
		const key = getIndexedToggleKey(this.state, parsed)
		if (!key) {
			this.warnNoOp(`Event toggle ${parsed} is not configured`)
			return
		}

		const isOn = !!this.state.eventToggle[key]
		if (mode === 'on' && isOn) return
		if (mode === 'off' && !isOn) return

		await this.runApiCommand('toggleButton', parsed)
	}

	async runScreenTrackStep(direction) {
		const next = stepSelectedScreenTrack(this.state, direction === 'previous' ? 'previous' : 'next')
		if (next.selectedScreenTrackId === this.state.selectedScreenTrackId) {
			return
		}

		this.state = next
		this.setVariableValues(buildVariableValues(this.state, this.config))
		this.checkAllFeedbacks()

		const selected = getSelectedScreenTrack(this.state)
		if (!selected?.id || !this.api || this.destroyed) return

		const attached = await readAttachedOrDetached(this.api, selected.id)
		if (this.destroyed) return
		this.state = applyScreenAttached(this.state, selected.id, attached)
		this.setVariableValues(buildVariableValues(this.state, this.config))
		this.checkAllFeedbacks()
	}

	async runEmeetingSet(mode = 'toggle') {
		const running = !!this.state.emeetingRunning
		if (mode === 'on' && running) return
		if (mode === 'off' && !running) return
		await this.runApiCommand('toggleEmeeting')
	}
}

export function startActionOkFlash(self, index, timeoutMs = ACTION_OK_FLASH_MS) {
	const parsed = parseIndex(index)
	if (!parsed) return
	if (!self.actionFlashTimers) self.actionFlashTimers = Object.create(null)
	self.state = setActionOkFlash(self.state, parsed, true)
	self.checkFeedbacks?.('event_action_index_ok')
	if (self.actionFlashTimers[parsed]) clearTimeout(self.actionFlashTimers[parsed])
	self.actionFlashTimers[parsed] = setTimeout(() => {
		delete self.actionFlashTimers[parsed]
		if (self.destroyed) return
		self.state = setActionOkFlash(self.state, parsed, false)
		self.checkFeedbacks?.('event_action_index_ok')
	}, timeoutMs)
}

export function clearActionFlashTimers(self) {
	for (const timer of Object.values(self.actionFlashTimers || {})) {
		clearTimeout(timer)
	}
	self.actionFlashTimers = Object.create(null)
}
