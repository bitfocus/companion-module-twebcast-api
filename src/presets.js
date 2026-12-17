import { combineRgb } from '@companion-module/base'

const WHITE = combineRgb(255, 255, 255)
const BLACK = combineRgb(0, 0, 0)
const NAV_BG = combineRgb(20, 60, 110)
const INFO_BG = combineRgb(45, 45, 45)
const ACTION_BG = combineRgb(20, 90, 55)
const TOGGLE_BG = combineRgb(70, 50, 20)
const TOGGLE_ON_BG = combineRgb(0, 150, 70)
const ACTIVE_GREEN = combineRgb(27, 138, 61)
const MEET_BG = combineRgb(20, 80, 120)
const MEET_ON_BG = combineRgb(0, 120, 180)
const MAINT_BG = combineRgb(110, 50, 20)
const SCREEN_BG = combineRgb(55, 35, 95)
const SCREEN_TEXT = combineRgb(165, 216, 243)

function buttonPreset({ name, text, bgcolor, color, actionId, options = {}, feedbacks = [] }) {
	return {
		type: 'simple',
		name,
		style: {
			text,
			size: '14',
			color: color ?? WHITE,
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
			bgcolor: BLACK,
			color: SCREEN_TEXT,
			actionId: 'screen_attach_toggle',
			options: { trackId: defaultScreenTrackId },
			feedbacks: [
				{
					feedbackId: 'screen_attached',
					options: { trackId: defaultScreenTrackId },
					style: { bgcolor: SCREEN_TEXT, color: BLACK },
				},
			],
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
		screen_track_prev: buttonPreset({
			name: 'Previous screen track',
			text: '$(twebcast:screen_track_prev_label)',
			bgcolor: SCREEN_BG,
			color: BLACK,
			actionId: 'screen_track_step',
			options: { direction: 'previous' },
			feedbacks: [
				{
					feedbackId: 'screen_track_has_prev',
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
			],
		}),
		screen_track_label: buttonPreset({
			name: 'Current screen track',
			text: '$(twebcast:selected_screen_track_label)',
			bgcolor: SCREEN_BG,
			color: BLACK,
			feedbacks: [
				{
					feedbackId: 'screen_track_exists',
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
			],
		}),
		screen_track_next: buttonPreset({
			name: 'Next screen track',
			text: '$(twebcast:screen_track_next_label)',
			bgcolor: SCREEN_BG,
			color: BLACK,
			actionId: 'screen_track_step',
			options: { direction: 'next' },
			feedbacks: [
				{
					feedbackId: 'screen_track_has_next',
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
			],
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
		dyn_participant_prev: buttonPreset({
			name: 'Main participant previous',
			text: '◀ Part',
			bgcolor: NAV_BG,
			actionId: 'main_participant_step',
			options: { direction: 'previous' },
		}),
		dyn_participant_next: buttonPreset({
			name: 'Main participant next',
			text: 'Part ▶',
			bgcolor: NAV_BG,
			actionId: 'main_participant_step',
			options: { direction: 'next' },
		}),
		dyn_participant_slot: buttonPreset({
			name: 'Main participant current slot',
			text: '$(twebcast:main_participant_current_slot)/$(twebcast:main_participant_slot_count)\n$(twebcast:main_participant_track_name)',
			bgcolor: INFO_BG,
		}),
		dyn_screen_prev: buttonPreset({
			name: 'Main screen previous',
			text: '◀ Scr',
			bgcolor: SCREEN_BG,
			actionId: 'main_screen_step',
			options: { direction: 'previous' },
		}),
		dyn_screen_next: buttonPreset({
			name: 'Main screen next',
			text: 'Scr ▶',
			bgcolor: SCREEN_BG,
			actionId: 'main_screen_step',
			options: { direction: 'next' },
		}),
		dyn_screen_play: buttonPreset({
			name: 'Main screen play/pause',
			text: 'Play/\nPause',
			bgcolor: SCREEN_BG,
			actionId: 'main_screen_play_toggle',
		}),
		dyn_screen_attach: buttonPreset({
			name: 'Main screen attach',
			text: 'Screen\nmode',
			bgcolor: BLACK,
			color: SCREEN_TEXT,
			actionId: 'main_screen_attach_toggle',
			feedbacks: [
				{
					feedbackId: 'main_screen_attached',
					options: {},
					style: { bgcolor: SCREEN_TEXT, color: BLACK },
				},
			],
		}),
		dyn_screen_up: buttonPreset({
			name: 'Main screen move up',
			text: 'Screen\n▲ Up',
			bgcolor: SCREEN_BG,
			actionId: 'main_screen_move_vertical',
			options: { direction: 'up' },
		}),
		dyn_screen_down: buttonPreset({
			name: 'Main screen move down',
			text: 'Screen\n▼ Down',
			bgcolor: SCREEN_BG,
			actionId: 'main_screen_move_vertical',
			options: { direction: 'down' },
		}),
		dyn_participant_slot_1: buttonPreset({
			name: 'Main participant slot 1',
			text: '$(twebcast:participant_slot_1_name)',
			bgcolor: combineRgb(238, 165, 201),
			color: BLACK,
			actionId: 'main_participant_goto_slot_index',
			options: { index: 1 },
			feedbacks: [
				{
					feedbackId: 'main_participant_slot_index_exists',
					options: { index: 1 },
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
				{
					feedbackId: 'main_participant_slot_index_active',
					options: { index: 1 },
					style: { bgcolor: ACTIVE_GREEN, color: WHITE },
				},
			],
		}),
		dyn_screen_slot_1: buttonPreset({
			name: 'Main screen slot 1',
			text: '$(twebcast:screen_slot_1_name)',
			bgcolor: combineRgb(165, 216, 243),
			color: BLACK,
			actionId: 'main_screen_goto_slot_index',
			options: { index: 1 },
			feedbacks: [
				{
					feedbackId: 'main_screen_slot_index_exists',
					options: { index: 1 },
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
				{
					feedbackId: 'main_screen_slot_index_active',
					options: { index: 1 },
					style: { bgcolor: ACTIVE_GREEN, color: WHITE },
				},
			],
		}),
		dyn_action_1: buttonPreset({
			name: 'Event action 1',
			text: '$(twebcast:action_1_name)',
			bgcolor: ACTION_BG,
			actionId: 'event_action_trigger_index',
			options: { index: 1 },
			feedbacks: [
				{
					feedbackId: 'event_action_index_exists',
					options: { index: 1 },
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
				{
					feedbackId: 'event_action_index_ok',
					options: { index: 1 },
					style: { bgcolor: ACTIVE_GREEN, color: WHITE },
				},
			],
		}),
		dyn_toggle_1: buttonPreset({
			name: 'Event toggle 1',
			text: '$(twebcast:toggle_1_name)',
			bgcolor: TOGGLE_BG,
			actionId: 'event_toggle_set_index',
			options: { index: 1, mode: 'toggle' },
			feedbacks: [
				{
					feedbackId: 'event_toggle_index_exists',
					options: { index: 1 },
					isInverted: true,
					style: { bgcolor: combineRgb(20, 20, 20), color: combineRgb(68, 68, 68) },
				},
				{
					feedbackId: 'event_toggle_index_active',
					options: { index: 1 },
					style: { bgcolor: ACTIVE_GREEN, color: WHITE },
				},
			],
		}),
		dyn_refresh: buttonPreset({
			name: 'Refresh event data',
			text: 'Refresh',
			bgcolor: MAINT_BG,
			actionId: 'refresh_event_data',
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
				{
					id: 'screen_track',
					type: 'simple',
					name: 'Current screen track',
					presets: ['screen_track_prev', 'screen_track_label', 'screen_track_next'],
				},
			],
		},
		{
			id: 'dynamic_templates',
			name: 'Dynamic templates',
			description:
				'Main-track controls that follow whatever event is connected. Used by the ready-made Stream Deck .companionconfig templates.',
			definitions: [
				{
					id: 'dynamic_participant',
					type: 'simple',
					name: 'Main participant',
					presets: ['dyn_participant_prev', 'dyn_participant_next', 'dyn_participant_slot'],
				},
				{
					id: 'dynamic_screen',
					type: 'simple',
					name: 'Main screen',
					presets: [
						'dyn_screen_prev',
						'dyn_screen_next',
						'dyn_screen_play',
						'dyn_screen_attach',
						'dyn_screen_up',
						'dyn_screen_down',
					],
				},
				{
					id: 'dynamic_event',
					type: 'simple',
					name: 'Indexed event buttons',
					presets: ['dyn_participant_slot_1', 'dyn_screen_slot_1', 'dyn_action_1', 'dyn_toggle_1', 'dyn_refresh'],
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
