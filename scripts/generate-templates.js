#!/usr/bin/env node
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const COLORS = {
	project: 13178647, // #c91717
	screen: 10868979, // #a5d8f3
	participant: 15640009, // #eea5c9
	event: 10656969, // #a29cc9
	dimBg: 1315860, // #141414
	dimFg: 4473924, // #444444
	toggleOnBg: 1804861, // #1b8a3d
	white: 16777215,
	black: 0,
	nav: 2236962, // #222222
	info: 2960685, // #2d2d2d
}

const INSTANCE_ID = 'twebcast'

export function createInstance() {
	return {
		instance_type: 'twebcast-api',
		sortOrder: 0,
		label: 'twebcast',
		isFirstInit: false,
		config: {
			baseUrl: 'https://live.twebcast.com',
			apiKey: '',
			eventId: '',
			pollIntervalSec: 3,
			requestTimeoutMs: 5000,
		},
		lastUpgradeIndex: 0,
		enabled: true,
	}
}

function createIdFactory(prefix) {
	let n = 0
	return (kind = 'id') => {
		n += 1
		return `${prefix}-${kind}-${String(n).padStart(4, '0')}`
	}
}

function pageNav(type) {
	return { type }
}

function button({ text, bgcolor, color, size = '14', actions = [], feedbacks = [] }) {
	return {
		type: 'button',
		style: {
			text,
			textExpression: false,
			size,
			png64: null,
			alignment: 'center:center',
			pngalignment: 'center:center',
			color: color ?? COLORS.white,
			bgcolor,
			show_topbar: 'default',
		},
		options: {
			relativeDelay: false,
			rotaryActions: false,
			stepAutoProgress: true,
		},
		feedbacks,
		steps: {
			0: {
				action_sets: {
					down: actions,
					up: [],
				},
				options: {
					runWhileHeld: [],
				},
			},
		},
	}
}

function twAction(idFn, action, options = {}) {
	return {
		id: idFn('act'),
		action,
		instance: INSTANCE_ID,
		options,
		delay: 0,
	}
}

function setPage(idFn, page) {
	return {
		id: idFn('act'),
		action: 'set_page',
		instance: 'internal',
		options: {
			controller_from_variable: false,
			controller: 'self',
			controller_variable: 'self',
			page_from_variable: false,
			page,
			page_variable: '1',
		},
		delay: 0,
	}
}

function twFeedback(idFn, type, options, style, isInverted = false) {
	return {
		id: idFn('fb'),
		type,
		instance_id: INSTANCE_ID,
		options,
		style,
		isInverted,
		children: [],
	}
}

function dimIfMissing(idFn, type, index) {
	return twFeedback(idFn, type, { index }, { bgcolor: COLORS.dimBg, color: COLORS.dimFg }, true)
}

function dimUnless(idFn, type) {
	return twFeedback(idFn, type, {}, { bgcolor: COLORS.dimBg, color: COLORS.dimFg }, true)
}

function screenTrackPrevButton(idFn) {
	return button({
		text: '$(twebcast:screen_track_prev_label)',
		bgcolor: COLORS.screen,
		color: COLORS.black,
		actions: [twAction(idFn, 'screen_track_step', { direction: 'previous' })],
		feedbacks: [dimUnless(idFn, 'screen_track_has_prev')],
	})
}

function screenTrackLabelButton(idFn) {
	return button({
		text: '$(twebcast:selected_screen_track_label)',
		bgcolor: COLORS.screen,
		color: COLORS.black,
		feedbacks: [dimUnless(idFn, 'screen_track_exists')],
	})
}

function screenTrackNextButton(idFn) {
	return button({
		text: '$(twebcast:screen_track_next_label)',
		bgcolor: COLORS.screen,
		color: COLORS.black,
		actions: [twAction(idFn, 'screen_track_step', { direction: 'next' })],
		feedbacks: [dimUnless(idFn, 'screen_track_has_next')],
	})
}

function slotButton(idFn, { kind, index, gotoAction, existsFeedback, activeFeedback, clusterColor }) {
	return button({
		text: `$(twebcast:${kind}_slot_${index}_name)`,
		bgcolor: clusterColor,
		color: COLORS.black,
		actions: [twAction(idFn, gotoAction, { index })],
		feedbacks: [
			dimIfMissing(idFn, existsFeedback, index),
			twFeedback(idFn, activeFeedback, { index }, { bgcolor: COLORS.toggleOnBg, color: COLORS.white }, false),
		],
	})
}

function actionButton(idFn, index) {
	return button({
		text: `$(twebcast:action_${index}_name)`,
		bgcolor: COLORS.event,
		color: COLORS.black,
		actions: [twAction(idFn, 'event_action_trigger_index', { index })],
		feedbacks: [
			dimIfMissing(idFn, 'event_action_index_exists', index),
			twFeedback(idFn, 'event_action_index_ok', { index }, { bgcolor: COLORS.toggleOnBg, color: COLORS.white }, false),
		],
	})
}

function toggleButton(idFn, index) {
	return button({
		text: `$(twebcast:toggle_${index}_name)`,
		bgcolor: COLORS.event,
		color: COLORS.black,
		actions: [twAction(idFn, 'event_toggle_set_index', { index, mode: 'toggle' })],
		feedbacks: [
			dimIfMissing(idFn, 'event_toggle_index_exists', index),
			twFeedback(
				idFn,
				'event_toggle_index_active',
				{ index },
				{ bgcolor: COLORS.toggleOnBg, color: COLORS.white },
				false,
			),
		],
	})
}

function screenModeButton(idFn) {
	return button({
		text: 'SCREEN\nMODE',
		bgcolor: COLORS.black,
		color: COLORS.screen,
		actions: [twAction(idFn, 'main_screen_attach_toggle')],
		feedbacks: [twFeedback(idFn, 'main_screen_attached', {}, { bgcolor: COLORS.screen, color: COLORS.black }, false)],
	})
}

function place(page, row, column, control) {
	const rowKey = String(row)
	const columnKey = String(column)
	if (!page.controls[rowKey]) page.controls[rowKey] = {}
	page.controls[rowKey][columnKey] = control
}

function createPage(name, gridSize) {
	return {
		name,
		gridSize,
		controls: {},
	}
}

function xlNavColumn(idFn, page, currentPage, { home = false } = {}) {
	place(page, 0, 0, pageNav('pageup'))
	place(page, 1, 0, pageNav('pagenum'))
	place(page, 2, 0, pageNav('pagedown'))
	if (home) {
		place(
			page,
			3,
			0,
			button({
				text: 'Home',
				bgcolor: COLORS.nav,
				actions: [setPage(idFn, 1)],
			}),
		)
	}
	return currentPage
}

export function generateXlConfig() {
	const idFn = createIdFactory('xl')
	const gridSize = { minRow: 0, maxRow: 3, minColumn: 0, maxColumn: 7 }
	const pages = {}

	const p1 = createPage('Start Page', gridSize)
	xlNavColumn(idFn, p1, 1)
	place(
		p1,
		3,
		0,
		button({
			text: 'Refresh',
			bgcolor: COLORS.project,
			actions: [twAction(idFn, 'refresh_event_data')],
		}),
	)
	place(
		p1,
		0,
		1,
		button({
			text: 'Project\nActions',
			bgcolor: COLORS.project,
			actions: [setPage(idFn, 3)],
		}),
	)
	place(
		p1,
		1,
		1,
		button({
			text: 'Toggles',
			bgcolor: COLORS.event,
			color: COLORS.black,
			actions: [setPage(idFn, 4)],
		}),
	)
	place(
		p1,
		2,
		1,
		button({
			text: 'Actions',
			bgcolor: COLORS.event,
			color: COLORS.black,
			actions: [setPage(idFn, 4)],
		}),
	)
	place(
		p1,
		3,
		1,
		button({
			text: '$(twebcast:event_id)',
			bgcolor: COLORS.info,
		}),
	)

	place(
		p1,
		0,
		3,
		button({
			text: 'SCREEN',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [setPage(idFn, 5)],
		}),
	)
	place(
		p1,
		0,
		4,
		button({
			text: '$(twebcast:main_screen_current_slot)',
			bgcolor: COLORS.screen,
			color: COLORS.black,
		}),
	)
	place(
		p1,
		0,
		5,
		button({
			text: 'GO TO\nSLOT #',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [setPage(idFn, 5)],
		}),
	)
	place(p1, 1, 3, screenModeButton(idFn))
	place(
		p1,
		1,
		4,
		button({
			text: 'PLAY /\nPAUSE',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_play_toggle')],
		}),
	)
	place(p1, 2, 3, screenTrackPrevButton(idFn))
	place(p1, 2, 4, screenTrackLabelButton(idFn))
	place(p1, 2, 5, screenTrackNextButton(idFn))
	place(
		p1,
		3,
		3,
		button({
			text: '< PREV',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'previous' })],
		}),
	)
	place(
		p1,
		3,
		4,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'next' })],
		}),
	)

	place(
		p1,
		0,
		6,
		button({
			text: '$(twebcast:main_participant_current_slot)',
			bgcolor: COLORS.participant,
			color: COLORS.black,
		}),
	)
	place(
		p1,
		0,
		7,
		button({
			text: 'PARTICIPANT',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [setPage(idFn, 2)],
		}),
	)
	place(
		p1,
		1,
		7,
		button({
			text: 'GO TO\nSLOT #',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [setPage(idFn, 2)],
		}),
	)
	place(
		p1,
		3,
		6,
		button({
			text: '< PREV',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_participant_step', { direction: 'previous' })],
		}),
	)
	place(
		p1,
		3,
		7,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_participant_step', { direction: 'next' })],
		}),
	)
	pages[1] = p1

	const p2 = createPage('Participant Position', gridSize)
	xlNavColumn(idFn, p2, 2, { home: true })
	const participantSlots = [
		...range(1, 7).map((n, i) => [0, 1 + i, n]),
		...range(8, 14).map((n, i) => [1, 1 + i, n]),
		...range(15, 21).map((n, i) => [2, 1 + i, n]),
		...range(22, 26).map((n, i) => [3, 1 + i, n]),
	]
	for (const [row, column, index] of participantSlots) {
		place(
			p2,
			row,
			column,
			slotButton(idFn, {
				kind: 'participant',
				index,
				gotoAction: 'main_participant_goto_slot_index',
				existsFeedback: 'main_participant_slot_index_exists',
				activeFeedback: 'main_participant_slot_index_active',
				clusterColor: COLORS.participant,
			}),
		)
	}
	place(
		p2,
		3,
		6,
		button({
			text: '< PREV',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_participant_step', { direction: 'previous' })],
		}),
	)
	place(
		p2,
		3,
		7,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_participant_step', { direction: 'next' })],
		}),
	)
	pages[2] = p2

	const p3 = createPage('Project Actions', gridSize)
	xlNavColumn(idFn, p3, 3, { home: true })
	const projectButtons = [
		[0, 1, 'Reload\nAll', 'reload_all'],
		[0, 2, 'Reload\nScreens', 'reload_screens'],
		[0, 3, 'Reload\nParticipants', 'reload_participants'],
		[1, 1, 'Refresh\nEvent', 'refresh_event_data'],
		[1, 2, 'E-Meeting\nStart', 'emeeting_set', { mode: 'on' }],
		[1, 3, 'E-Meeting\nStop', 'emeeting_set', { mode: 'off' }],
	]
	for (const [row, column, text, action, options] of projectButtons) {
		place(
			p3,
			row,
			column,
			button({
				text,
				bgcolor: COLORS.project,
				actions: [twAction(idFn, action, options || {})],
			}),
		)
	}
	pages[3] = p3

	const p4 = createPage('Actions & Toggles', gridSize)
	xlNavColumn(idFn, p4, 4, { home: true })
	for (let index = 1; index <= 7; index++) {
		place(p4, 0, index, actionButton(idFn, index))
		place(p4, 1, index, toggleButton(idFn, index))
	}
	pages[4] = p4

	const p5 = createPage('Screen Position', gridSize)
	xlNavColumn(idFn, p5, 5, { home: true })
	const screenSlots = [
		...range(1, 7).map((n, i) => [0, 1 + i, n]),
		...range(8, 14).map((n, i) => [1, 1 + i, n]),
		...range(15, 21).map((n, i) => [2, 1 + i, n]),
		...range(22, 23).map((n, i) => [3, 1 + i, n]),
	]
	for (const [row, column, index] of screenSlots) {
		place(
			p5,
			row,
			column,
			slotButton(idFn, {
				kind: 'screen',
				index,
				gotoAction: 'main_screen_goto_slot_index',
				existsFeedback: 'main_screen_slot_index_exists',
				activeFeedback: 'main_screen_slot_index_active',
				clusterColor: COLORS.screen,
			}),
		)
	}
	place(
		p5,
		3,
		3,
		button({
			text: '↑',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_move_vertical', { direction: 'up' })],
		}),
	)
	place(
		p5,
		3,
		4,
		button({
			text: '↓',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_move_vertical', { direction: 'down' })],
		}),
	)
	place(
		p5,
		3,
		5,
		button({
			text: 'PLAY /\nPAUSE',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_play_toggle')],
		}),
	)
	place(
		p5,
		3,
		6,
		button({
			text: '< PREV',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'previous' })],
		}),
	)
	place(
		p5,
		3,
		7,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'next' })],
		}),
	)
	pages[5] = p5

	return wrapConfig(pages)
}

export function generateSmallConfig() {
	const idFn = createIdFactory('sm')
	const gridSize = { minRow: 0, maxRow: 2, minColumn: 0, maxColumn: 4 }
	const pages = {}

	const p1 = createPage('Start Page', gridSize)
	place(p1, 0, 0, pageNav('pageup'))
	place(
		p1,
		1,
		0,
		button({
			text: 'Refresh',
			bgcolor: COLORS.project,
			actions: [twAction(idFn, 'refresh_event_data')],
		}),
	)
	place(p1, 2, 0, pageNav('pagedown'))
	place(
		p1,
		0,
		1,
		button({
			text: 'Project\nActions',
			bgcolor: COLORS.project,
			actions: [setPage(idFn, 3)],
		}),
	)
	place(
		p1,
		0,
		2,
		button({
			text: 'Screen\nControls',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [setPage(idFn, 6)],
		}),
	)
	place(
		p1,
		0,
		3,
		button({
			text: '$(twebcast:main_screen_current_slot)',
			bgcolor: COLORS.screen,
			color: COLORS.black,
		}),
	)
	place(
		p1,
		0,
		4,
		button({
			text: '$(twebcast:main_participant_current_slot)',
			bgcolor: COLORS.participant,
			color: COLORS.black,
		}),
	)
	place(
		p1,
		1,
		1,
		button({
			text: 'Actions/\nToggles',
			bgcolor: COLORS.event,
			color: COLORS.black,
			actions: [setPage(idFn, 4)],
		}),
	)
	place(
		p1,
		1,
		2,
		button({
			text: 'SCREEN\nSLOTS',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [setPage(idFn, 5)],
		}),
	)
	place(
		p1,
		1,
		3,
		button({
			text: '< PREV',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'previous' })],
		}),
	)
	place(
		p1,
		1,
		4,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'next' })],
		}),
	)
	place(p1, 2, 1, screenModeButton(idFn))
	place(
		p1,
		2,
		2,
		button({
			text: 'PART.\nSLOTS',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [setPage(idFn, 2)],
		}),
	)
	place(
		p1,
		2,
		3,
		button({
			text: '< PREV',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_participant_step', { direction: 'previous' })],
		}),
	)
	place(
		p1,
		2,
		4,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.participant,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_participant_step', { direction: 'next' })],
		}),
	)
	pages[1] = p1

	const p2 = createPage('Participant Position', gridSize)
	smallNav(idFn, p2)
	placeSmallSlots(idFn, p2, 12, {
		kind: 'participant',
		gotoAction: 'main_participant_goto_slot_index',
		existsFeedback: 'main_participant_slot_index_exists',
		activeFeedback: 'main_participant_slot_index_active',
		clusterColor: COLORS.participant,
	})
	pages[2] = p2

	const p3 = createPage('Project Actions', gridSize)
	smallNav(idFn, p3)
	const smallProject = [
		[0, 1, 'Reload\nAll', 'reload_all'],
		[0, 2, 'Reload\nScreens', 'reload_screens'],
		[0, 3, 'Reload\nParticipants', 'reload_participants'],
		[1, 1, 'Refresh\nEvent', 'refresh_event_data'],
		[1, 2, 'E-Meeting\nStart', 'emeeting_set', { mode: 'on' }],
		[1, 3, 'E-Meeting\nStop', 'emeeting_set', { mode: 'off' }],
	]
	for (const [row, column, text, action, options] of smallProject) {
		place(
			p3,
			row,
			column,
			button({
				text,
				bgcolor: COLORS.project,
				actions: [twAction(idFn, action, options || {})],
			}),
		)
	}
	pages[3] = p3

	const p4 = createPage('Actions & Toggles', gridSize)
	smallNav(idFn, p4)
	for (let index = 1; index <= 4; index++) {
		place(p4, 0, index, actionButton(idFn, index))
		place(p4, 1, index, toggleButton(idFn, index))
	}
	pages[4] = p4

	const p5 = createPage('Screen Position', gridSize)
	smallNav(idFn, p5)
	placeSmallSlots(idFn, p5, 12, {
		kind: 'screen',
		gotoAction: 'main_screen_goto_slot_index',
		existsFeedback: 'main_screen_slot_index_exists',
		activeFeedback: 'main_screen_slot_index_active',
		clusterColor: COLORS.screen,
	})
	pages[5] = p5

	const p6 = createPage('Screen Controls', gridSize)
	smallNav(idFn, p6)
	place(
		p6,
		0,
		1,
		button({
			text: '↑',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_move_vertical', { direction: 'up' })],
		}),
	)
	place(
		p6,
		0,
		2,
		button({
			text: '↓',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_move_vertical', { direction: 'down' })],
		}),
	)
	place(
		p6,
		0,
		3,
		button({
			text: 'PLAY /\nPAUSE',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_play_toggle')],
		}),
	)
	place(p6, 0, 4, screenModeButton(idFn))
	place(
		p6,
		1,
		1,
		button({
			text: '< PREV',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'previous' })],
		}),
	)
	place(
		p6,
		1,
		2,
		button({
			text: 'NEXT >',
			bgcolor: COLORS.screen,
			color: COLORS.black,
			actions: [twAction(idFn, 'main_screen_step', { direction: 'next' })],
		}),
	)
	place(p6, 2, 1, screenTrackPrevButton(idFn))
	place(p6, 2, 2, screenTrackLabelButton(idFn))
	place(p6, 2, 3, screenTrackNextButton(idFn))
	pages[6] = p6

	return wrapConfig(pages)
}

function smallNav(idFn, page) {
	place(page, 0, 0, pageNav('pageup'))
	place(
		page,
		1,
		0,
		button({
			text: 'Home',
			bgcolor: COLORS.nav,
			actions: [setPage(idFn, 1)],
		}),
	)
	place(page, 2, 0, pageNav('pagedown'))
}

function placeSmallSlots(idFn, page, count, spec) {
	let index = 1
	for (let row = 0; row <= 2; row++) {
		for (let column = 1; column <= 4; column++) {
			if (index > count) return
			place(page, row, column, slotButton(idFn, { ...spec, index }))
			index += 1
		}
	}
}

function wrapConfig(pages) {
	return {
		version: 4,
		type: 'full',
		pages,
		instances: {
			[INSTANCE_ID]: createInstance(),
		},
		triggers: {},
		custom_variables: {},
		surfaces: {},
		surfaceGroups: {},
	}
}

function range(from, to) {
	const out = []
	for (let n = from; n <= to; n++) out.push(n)
	return out
}

export function templateFileName(kind) {
	return kind === 'xl' ? 'twebcast-streamdeck-xl.companionconfig' : 'twebcast-streamdeck-small.companionconfig'
}

export function writeTemplates(outDir) {
	mkdirSync(outDir, { recursive: true })
	const files = {
		xl: generateXlConfig(),
		small: generateSmallConfig(),
	}
	const written = {}
	for (const [kind, config] of Object.entries(files)) {
		const filePath = join(outDir, templateFileName(kind))
		writeFileSync(filePath, `${JSON.stringify(config, null, 2)}\n`)
		written[kind] = filePath
	}
	return written
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]
if (isDirectRun) {
	const root = join(dirname(fileURLToPath(import.meta.url)), '..')
	const written = writeTemplates(join(root, 'templates'))
	for (const filePath of Object.values(written)) {
		console.log(`Wrote ${filePath}`)
	}
}
