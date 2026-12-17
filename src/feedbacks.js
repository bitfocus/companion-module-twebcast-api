import { combineRgb } from '@companion-module/base'
import { ACTION_BUTTONS, INDEX_OPTION_MAX, INDEX_OPTION_MIN, TOGGLE_BUTTONS } from './constants.js'
import {
	getIndexedActionId,
	getIndexedToggleKey,
	getMainParticipantTrack,
	getMainScreenTrack,
	getScreenTracks,
	getSlotAtIndex,
	hasNextScreenTrack,
	hasPrevScreenTrack,
	isActionConfigured,
	isActionOkFlashing,
	isMainScreenAttached,
	isScreenAttached,
	isSlotIndexActive,
	isToggleOn,
	isTrackOnSlot,
	pickMainParticipantTrack,
	toggleKey,
	trackChoices,
} from './state.js'

const GREEN_ON = {
	bgcolor: combineRgb(27, 138, 61),
	color: combineRgb(255, 255, 255),
}

const SCREEN_ATTACHED_STYLE = {
	bgcolor: combineRgb(165, 216, 243),
	color: combineRgb(0, 0, 0),
}

function indexOption(label) {
	return {
		id: 'index',
		type: 'number',
		label,
		default: 1,
		min: INDEX_OPTION_MIN,
		max: INDEX_OPTION_MAX,
		step: 1,
		clampValues: true,
	}
}

export function UpdateFeedbacks(self) {
	const choices = trackChoices(self.state.tracks, { emptyLabel: 'Waiting for tracks…' })
	const defaultTrackId = self.getDefaultTrackId() || choices[0]?.id || ''

	self.setFeedbackDefinitions({
		track_on_slot: {
			name: 'Track is on slot N',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 140, 70),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					id: 'trackId',
					type: 'dropdown',
					label: 'Track',
					default: defaultTrackId,
					choices,
					minChoicesForSearch: 8,
				},
				{
					id: 'slot',
					type: 'number',
					label: 'Slot (1-based)',
					default: 1,
					min: 1,
					max: 999,
					clampValues: true,
				},
			],
			callback: (feedback) => {
				const trackId = feedback.options.trackId || pickMainParticipantTrack(self.state.tracks)?.id
				return isTrackOnSlot(self.state, trackId, feedback.options.slot)
			},
		},
		toggle_on: {
			name: 'Toggle is on',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 140, 70),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					id: 'button',
					type: 'dropdown',
					label: 'Toggle',
					default: 1,
					choices: TOGGLE_BUTTONS.map((button) => ({ id: button, label: `Toggle ${button}` })),
				},
			],
			callback: (feedback) => isToggleOn(self.state, feedback.options.button),
		},
		action_configured: {
			name: 'Action is configured',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 90, 160),
				color: combineRgb(255, 255, 255),
			},
			options: [
				{
					id: 'button',
					type: 'dropdown',
					label: 'Action',
					default: 1,
					choices: ACTION_BUTTONS.map((button) => ({ id: button, label: `Action ${button}` })),
				},
			],
			callback: (feedback) => isActionConfigured(self.state, feedback.options.button),
		},
		emeeting_running: {
			name: 'E-meeting is running',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 120, 180),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => !!self.state.emeetingRunning,
		},
		last_command_ok: {
			name: 'Last command succeeded',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(0, 140, 70),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => self.state.lastResult === 'ok',
		},
		last_command_failed: {
			name: 'Last command failed',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(180, 30, 30),
				color: combineRgb(255, 255, 255),
			},
			options: [],
			callback: () => self.state.lastResult === 'failed',
		},
		main_participant_slot_index_active: {
			name: 'Main participant slot #N is active',
			type: 'boolean',
			defaultStyle: { ...GREEN_ON },
			options: [indexOption('Slot index (1-based)')],
			callback: (feedback) => isSlotIndexActive(getMainParticipantTrack(self.state), feedback.options.index),
		},
		main_participant_slot_index_exists: {
			name: 'Main participant slot #N exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(20, 20, 20),
				color: combineRgb(68, 68, 68),
			},
			options: [indexOption('Slot index (1-based)')],
			callback: (feedback) => !!getSlotAtIndex(getMainParticipantTrack(self.state), feedback.options.index),
		},
		main_screen_slot_index_active: {
			name: 'Main screen slot #N is active',
			type: 'boolean',
			defaultStyle: { ...GREEN_ON },
			options: [indexOption('Slot index (1-based)')],
			callback: (feedback) => isSlotIndexActive(getMainScreenTrack(self.state), feedback.options.index),
		},
		main_screen_slot_index_exists: {
			name: 'Main screen slot #N exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(20, 20, 20),
				color: combineRgb(68, 68, 68),
			},
			options: [indexOption('Slot index (1-based)')],
			callback: (feedback) => !!getSlotAtIndex(getMainScreenTrack(self.state), feedback.options.index),
		},
		event_action_index_exists: {
			name: 'Event action #N exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(162, 156, 201),
				color: combineRgb(0, 0, 0),
			},
			options: [indexOption('Action index (1-based)')],
			callback: (feedback) => !!getIndexedActionId(self.state, feedback.options.index),
		},
		event_toggle_index_exists: {
			name: 'Event toggle #N exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(162, 156, 201),
				color: combineRgb(0, 0, 0),
			},
			options: [indexOption('Toggle index (1-based)')],
			callback: (feedback) => !!getIndexedToggleKey(self.state, feedback.options.index),
		},
		event_toggle_index_active: {
			name: 'Event toggle #N is on',
			type: 'boolean',
			defaultStyle: { ...GREEN_ON },
			options: [indexOption('Toggle index (1-based)')],
			callback: (feedback) => !!self.state.eventToggle?.[toggleKey(feedback.options.index)],
		},
		main_screen_attached: {
			name: 'Main screen is attached',
			type: 'boolean',
			defaultStyle: { ...SCREEN_ATTACHED_STYLE },
			options: [],
			callback: () => isMainScreenAttached(self.state),
		},
		screen_attached: {
			name: 'Screen is attached',
			type: 'boolean',
			defaultStyle: { ...SCREEN_ATTACHED_STYLE },
			options: [
				{
					id: 'trackId',
					type: 'dropdown',
					label: 'Track',
					default: self.getDefaultTrackId(['screen']) || '',
					choices: trackChoices(self.state.tracks, {
						types: ['screen'],
						emptyLabel: 'Waiting for screen tracks…',
					}),
					minChoicesForSearch: 8,
				},
			],
			callback: (feedback) => isScreenAttached(self.state, feedback.options.trackId),
		},
		event_action_index_ok: {
			name: 'Event action #N succeeded (flash)',
			type: 'boolean',
			defaultStyle: { ...GREEN_ON },
			options: [indexOption('Action index (1-based)')],
			callback: (feedback) => isActionOkFlashing(self.state, feedback.options.index),
		},
		screen_track_has_prev: {
			name: 'Previous screen track exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(20, 20, 20),
				color: combineRgb(68, 68, 68),
			},
			options: [],
			callback: () => hasPrevScreenTrack(self.state),
		},
		screen_track_has_next: {
			name: 'Next screen track exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(20, 20, 20),
				color: combineRgb(68, 68, 68),
			},
			options: [],
			callback: () => hasNextScreenTrack(self.state),
		},
		screen_track_exists: {
			name: 'A screen track exists',
			type: 'boolean',
			defaultStyle: {
				bgcolor: combineRgb(20, 20, 20),
				color: combineRgb(68, 68, 68),
			},
			options: [],
			callback: () => getScreenTracks(self.state).length > 0,
		},
	})
}
