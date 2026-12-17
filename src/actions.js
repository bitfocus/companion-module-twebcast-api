import { ACTION_BUTTONS, TOGGLE_BUTTONS } from './constants.js'
import { trackChoices } from './state.js'

function trackOption(self, { types, emptyLabel, tooltip } = {}) {
	const choices = trackChoices(self.state.tracks, { types, emptyLabel })
	return {
		id: 'trackId',
		type: 'dropdown',
		label: 'Track',
		tooltip,
		default: self.getDefaultTrackId(types) || choices[0]?.id || '',
		choices,
		minChoicesForSearch: 8,
	}
}

export function UpdateActions(self) {
	const trackField = trackOption(self, {
		tooltip: 'Defaults to the main participant track.',
		emptyLabel: 'Waiting for tracks…',
	})
	const screenTrackField = trackOption(self, {
		types: ['screen'],
		emptyLabel: 'Waiting for screen tracks…',
		tooltip: 'Screen tracks only. Play/pause, attach, and move up/down apply to the selected screen.',
	})

	self.setActionDefinitions({
		next_slot: {
			name: 'Next slot',
			options: [trackField],
			callback: async (action) => {
				await self.runTrackCommand('moveNext', action.options.trackId)
			},
		},
		previous_slot: {
			name: 'Previous slot',
			options: [trackField],
			callback: async (action) => {
				await self.runTrackCommand('movePrevious', action.options.trackId)
			},
		},
		goto_slot: {
			name: 'Go to slot',
			options: [
				trackField,
				{
					id: 'slot',
					type: 'number',
					label: 'Slot (1-based)',
					default: 1,
					min: 1,
					max: 999,
					step: 1,
					clampValues: true,
					tooltip: '1-based slot number. Expressions are allowed.',
				},
			],
			callback: async (action) => {
				const slot = Number(action.options.slot)
				if (!Number.isFinite(slot) || slot < 1) {
					self.recordCommandFailure('Invalid slot number')
					return
				}
				await self.runTrackCommand('gotoSlot', action.options.trackId, slot)
			},
		},
		run_action: {
			name: 'Run action button',
			options: [
				{
					id: 'button',
					type: 'dropdown',
					label: 'Action',
					default: 1,
					choices: ACTION_BUTTONS.map((button) => ({ id: button, label: `Action ${button}` })),
				},
			],
			callback: async (action) => {
				await self.runApiCommand('runAction', action.options.button)
			},
		},
		toggle_button: {
			name: 'Toggle button',
			options: [
				{
					id: 'button',
					type: 'dropdown',
					label: 'Toggle',
					default: 1,
					choices: TOGGLE_BUTTONS.map((button) => ({ id: button, label: `Toggle ${button}` })),
				},
			],
			callback: async (action) => {
				await self.runApiCommand('toggleButton', action.options.button)
			},
		},
		toggle_emeeting: {
			name: 'Toggle e-meeting',
			options: [],
			callback: async () => {
				await self.runApiCommand('toggleEmeeting')
			},
		},
		screen_play_toggle: {
			name: 'Screen play/pause toggle',
			options: [screenTrackField],
			callback: async (action) => {
				await self.runTrackCommand('playToggle', action.options.trackId)
			},
		},
		screen_attach_toggle: {
			name: 'Screen attach toggle',
			options: [screenTrackField],
			callback: async (action) => {
				await self.runTrackCommand('attachToggle', action.options.trackId)
			},
		},
		screen_move_up: {
			name: 'Screen: Move up',
			options: [screenTrackField],
			callback: async (action) => {
				await self.runTrackCommand('moveUp', action.options.trackId)
			},
		},
		screen_move_down: {
			name: 'Screen: Move down',
			options: [screenTrackField],
			callback: async (action) => {
				await self.runTrackCommand('moveDown', action.options.trackId)
			},
		},
		reload_participants: {
			name: 'Reload participants',
			options: [],
			callback: async () => {
				await self.runApiCommand('reloadParticipants')
			},
		},
		reload_screens: {
			name: 'Reload screens',
			options: [],
			callback: async () => {
				await self.runApiCommand('reloadScreens')
			},
		},
		reload_all: {
			name: 'Reload all',
			options: [],
			callback: async () => {
				await self.runApiCommand('reloadAll')
			},
		},
		refresh_state: {
			name: 'Refresh state now',
			options: [],
			callback: async () => {
				await self.pollNow()
			},
		},
	})
}
