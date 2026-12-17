import { combineRgb } from '@companion-module/base'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)
const NAV_BG = combineRgb(20, 60, 110)
const INFO_BG = combineRgb(45, 45, 45)
const ACTION_BG = combineRgb(20, 90, 55)
const TOGGLE_BG = combineRgb(70, 50, 20)
const TOGGLE_ON_BG = combineRgb(0, 150, 70)
const MEET_BG = combineRgb(20, 80, 120)
const MEET_ON_BG = combineRgb(0, 120, 180)
const MAINT_BG = combineRgb(110, 50, 20)
const SCREEN_BG = combineRgb(55, 35, 95)

function buttonPreset({ name, text, bgcolor, actionId, options = {}, feedbacks = [] }) {
	return {
		type: 'simple',
		name,
		style: {
			text,
			size: '14',
			color: WHITE,
			bgcolor: bgcolor ?? BLACK,
		},
		steps: [
			{
				down: actionId
					? [
							{
								actionId,
								options,
							},
						]
					: [],
				up: [],
			},
		],
		feedbacks,
	}
}

export function UpdatePresets(self) {
	const defaultTrackId = self.getDefaultTrackId() || ''
	const defaultScreenTrackId = self.getDefaultTrackId(['screen']) || ''

	const presets = {
		prev_slot: buttonPreset({
			name: 'Previous slot',
			text: '◀ Prev',
			bgcolor: NAV_BG,
			actionId: 'previous_slot',
			options: { trackId: defaultTrackId },
		}),
		next_slot: buttonPreset({
			name: 'Next slot',
			text: 'Next ▶',
			bgcolor: NAV_BG,
			actionId: 'next_slot',
			options: { trackId: defaultTrackId },
		}),
		current_slot: buttonPreset({
			name: 'Current slot',
			text: '$(twebcast:main_slot)/$(twebcast:main_slot_count)\n$(twebcast:main_slot_name)',
			bgcolor: INFO_BG,
		}),
		action_1: buttonPreset({
			name: 'Action 1',
			text: 'Action 1',
			bgcolor: ACTION_BG,
			actionId: 'run_action',
			options: { button: 1 },
		}),
		action_2: buttonPreset({
			name: 'Action 2',
			text: 'Action 2',
			bgcolor: ACTION_BG,
			actionId: 'run_action',
			options: { button: 2 },
		}),
		action_3: buttonPreset({
			name: 'Action 3',
			text: 'Action 3',
			bgcolor: ACTION_BG,
			actionId: 'run_action',
			options: { button: 3 },
		}),
		toggle_1: buttonPreset({
			name: 'Toggle 1',
			text: 'Toggle 1',
			bgcolor: TOGGLE_BG,
			actionId: 'toggle_button',
			options: { button: 1 },
			feedbacks: [
				{
					feedbackId: 'toggle_on',
					options: { button: 1 },
					style: { bgcolor: TOGGLE_ON_BG, color: WHITE },
				},
			],
		}),
		toggle_2: buttonPreset({
			name: 'Toggle 2',
			text: 'Toggle 2',
			bgcolor: TOGGLE_BG,
			actionId: 'toggle_button',
			options: { button: 2 },
			feedbacks: [
				{
					feedbackId: 'toggle_on',
					options: { button: 2 },
					style: { bgcolor: TOGGLE_ON_BG, color: WHITE },
				},
			],
		}),
		toggle_3: buttonPreset({
			name: 'Toggle 3',
			text: 'Toggle 3',
			bgcolor: TOGGLE_BG,
			actionId: 'toggle_button',
			options: { button: 3 },
			feedbacks: [
				{
					feedbackId: 'toggle_on',
					options: { button: 3 },
					style: { bgcolor: TOGGLE_ON_BG, color: WHITE },
				},
			],
		}),
		emeeting: buttonPreset({
			name: 'E-meeting',
			text: 'E-meeting',
			bgcolor: MEET_BG,
			actionId: 'toggle_emeeting',
			options: {},
			feedbacks: [
				{
					feedbackId: 'emeeting_running',
					options: {},
					style: { bgcolor: MEET_ON_BG, color: WHITE },
				},
			],
		}),
		screen_play_toggle: buttonPreset({
			name: 'Screen play/pause',
			text: 'Screen\nplay/pause',
			bgcolor: SCREEN_BG,
			actionId: 'screen_play_toggle',
			options: { trackId: defaultScreenTrackId },
		}),
		screen_attach_toggle: buttonPreset({
			name: 'Screen attach',
			text: 'Screen\nattach',
			bgcolor: SCREEN_BG,
			actionId: 'screen_attach_toggle',
			options: { trackId: defaultScreenTrackId },
		}),
		screen_move_up: buttonPreset({
			name: 'Screen: Move up',
			text: 'Screen\n▲ Up',
			bgcolor: SCREEN_BG,
			actionId: 'screen_move_up',
			options: { trackId: defaultScreenTrackId },
		}),
		screen_move_down: buttonPreset({
			name: 'Screen: Move down',
			text: 'Screen\n▼ Down',
			bgcolor: SCREEN_BG,
			actionId: 'screen_move_down',
			options: { trackId: defaultScreenTrackId },
		}),
		reload_participants: buttonPreset({
			name: 'Reload participants',
			text: 'Reload\nparticipants',
			bgcolor: MAINT_BG,
			actionId: 'reload_participants',
		}),
		reload_screens: buttonPreset({
			name: 'Reload screens',
			text: 'Reload\nscreens',
			bgcolor: MAINT_BG,
			actionId: 'reload_screens',
		}),
		reload_all: buttonPreset({
			name: 'Reload all',
			text: 'Reload\nall',
			bgcolor: MAINT_BG,
			actionId: 'reload_all',
		}),
	}

	const structure = [
		{
			id: 'show_control',
			name: 'Show control',
			description: 'Navigate the main participant track and show the current slot.',
			definitions: [
				{
					id: 'show_control_nav',
					type: 'simple',
					name: 'Navigation',
					presets: ['prev_slot', 'next_slot', 'current_slot'],
				},
			],
		},
		{
			id: 'event_buttons',
			name: 'Event buttons',
			description: 'Event action buttons, toggles, and e-meeting.',
			definitions: [
				{
					id: 'event_actions',
					type: 'simple',
					name: 'Actions',
					presets: ['action_1', 'action_2', 'action_3'],
				},
				{
					id: 'event_toggles',
					type: 'simple',
					name: 'Toggles',
					presets: ['toggle_1', 'toggle_2', 'toggle_3', 'emeeting'],
				},
			],
		},
		{
			id: 'screen_controls',
			name: 'Screen controls',
			description: 'Play/pause, attach, and move the selected screen track. Screen tracks only.',
			definitions: [
				{
					id: 'screen_playback',
					type: 'simple',
					name: 'Playback',
					presets: ['screen_play_toggle', 'screen_attach_toggle'],
				},
				{
					id: 'screen_move',
					type: 'simple',
					name: 'Move',
					presets: ['screen_move_up', 'screen_move_down'],
				},
			],
		},
		{
			id: 'maintenance',
			name: 'Maintenance',
			description: 'Reload participant and screen clients. Does not include reset-event.',
			definitions: [
				{
					id: 'reloads',
					type: 'simple',
					name: 'Reloads',
					presets: ['reload_participants', 'reload_screens', 'reload_all'],
				},
			],
		},
	]

	self.setPresetDefinitions(structure, presets)
}
