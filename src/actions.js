import {
	ACTION_BUTTONS,
	INDEX_OPTION_MAX,
	INDEX_OPTION_MIN,
	INDEXED_ACTION_COUNT,
	INDEXED_SLOT_COUNT,
	INDEXED_TOGGLE_COUNT,
	TOGGLE_BUTTONS,
} from './constants.js'
import { trackChoices } from './state.js'

function indexOption({ label, tooltip, max = INDEX_OPTION_MAX } = {}) {
	return {
		id: 'index',
		type: 'number',
		label: label || 'Index (1-based)',
		default: 1,
		min: INDEX_OPTION_MIN,
		max,
		step: 1,
		clampValues: true,
		tooltip: tooltip || '1-based index. No-op with a warning if that item does not exist.',
	}
}

function directionOption(choices, defaultId) {
	return {
		id: 'direction',
		type: 'dropdown',
		label: 'Direction',
		default: defaultId,
		choices,
	}
}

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
		refresh_event_data: {
			name: 'Refresh event data',
			options: [],
			callback: async () => {
				await self.pollNow()
			},
		},
		main_participant_goto_slot_index: {
			name: 'Main participant: Jump to slot #N',
			options: [
				indexOption({
					label: 'Slot index (1-based)',
					max: INDEX_OPTION_MAX,
					tooltip: `Jump to slot N on the main participant track (templates use 1–${INDEXED_SLOT_COUNT}).`,
				}),
			],
			callback: async (action) => {
				await self.runIndexedGoto('participant', action.options.index)
			},
		},
		main_participant_step: {
			name: 'Main participant: Next / Previous slot',
			options: [
				directionOption(
					[
						{ id: 'next', label: 'Next' },
						{ id: 'previous', label: 'Previous' },
					],
					'next',
				),
			],
			callback: async (action) => {
				const method = action.options.direction === 'previous' ? 'movePrevious' : 'moveNext'
				await self.runIndexedTrackCommand('participant', method)
			},
		},
		main_screen_goto_slot_index: {
			name: 'Main screen: Jump to slot #N',
			options: [
				indexOption({
					label: 'Slot index (1-based)',
					tooltip: `Jump to slot N on the main screen track (templates use 1–${INDEXED_SLOT_COUNT}).`,
				}),
			],
			callback: async (action) => {
				await self.runIndexedGoto('screen', action.options.index)
			},
		},
		main_screen_step: {
			name: 'Main screen: Next / Previous slot',
			options: [
				directionOption(
					[
						{ id: 'next', label: 'Next' },
						{ id: 'previous', label: 'Previous' },
					],
					'next',
				),
			],
			callback: async (action) => {
				const method = action.options.direction === 'previous' ? 'movePrevious' : 'moveNext'
				await self.runIndexedTrackCommand('screen', method)
			},
		},
		main_screen_move_vertical: {
			name: 'Main screen: Move up / down',
			options: [
				directionOption(
					[
						{ id: 'up', label: 'Up' },
						{ id: 'down', label: 'Down' },
					],
					'up',
				),
			],
			callback: async (action) => {
				const method = action.options.direction === 'down' ? 'moveDown' : 'moveUp'
				await self.runIndexedTrackCommand('screen', method)
			},
		},
		main_screen_play_toggle: {
			name: 'Main screen: Toggle play/pause',
			options: [],
			callback: async () => {
				await self.runIndexedTrackCommand('screen', 'playToggle')
			},
		},
		main_screen_attach_toggle: {
			name: 'Main screen: Toggle attach to participant',
			options: [],
			callback: async () => {
				await self.runIndexedTrackCommand('screen', 'attachToggle')
			},
		},
		screen_track_step: {
			name: 'Current screen track: Previous / Next',
			options: [
				directionOption(
					[
						{ id: 'previous', label: 'Previous screen track' },
						{ id: 'next', label: 'Next screen track' },
					],
					'next',
				),
			],
			callback: async (action) => {
				await self.runScreenTrackStep(action.options.direction)
			},
		},
		event_action_trigger_index: {
			name: 'Event action: Trigger #N',
			options: [
				indexOption({
					label: 'Action index (1-based)',
					tooltip: `Trigger event action N (templates use 1–${INDEXED_ACTION_COUNT}).`,
				}),
			],
			callback: async (action) => {
				await self.runIndexedEventAction(action.options.index)
			},
		},
		event_toggle_set_index: {
			name: 'Event toggle: Toggle / Set #N',
			options: [
				indexOption({
					label: 'Toggle index (1-based)',
					tooltip: `Operate event toggle N (templates use 1–${INDEXED_TOGGLE_COUNT}).`,
				}),
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					default: 'toggle',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'Set ON' },
						{ id: 'off', label: 'Set OFF' },
					],
				},
			],
			callback: async (action) => {
				await self.runIndexedEventToggle(action.options.index, action.options.mode)
			},
		},
		emeeting_set: {
			name: 'E-meeting: Set',
			options: [
				{
					id: 'mode',
					type: 'dropdown',
					label: 'Mode',
					default: 'toggle',
					choices: [
						{ id: 'toggle', label: 'Toggle' },
						{ id: 'on', label: 'Start' },
						{ id: 'off', label: 'Stop' },
					],
				},
			],
			callback: async (action) => {
				await self.runEmeetingSet(action.options.mode)
			},
		},
	})
}
