import { combineRgb } from '@companion-module/base'
import { ACTION_BUTTONS, TOGGLE_BUTTONS } from './constants.js'
import { isActionConfigured, isToggleOn, isTrackOnSlot, pickMainParticipantTrack, trackChoices } from './state.js'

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
	})
}
