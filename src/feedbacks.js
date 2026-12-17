const { combineRgb } = require('@companion-module/base')
const { actionOptions } = require('./actions')

module.exports = async function (self) {
	self.setFeedbackDefinitions({
		actionState: {
			name: 'Action Enabled',
			type: 'boolean',
			label: 'Is action button avaialble',
			defaultStyle: {
				bgcolor: combineRgb(255, 0, 0),
				color: combineRgb(0, 0, 0),
			},
			options: actionOptions.actionButton,
			callback: (feedback) => {
				console.log('Hello world!', feedback, arguments)
				console.log(self.state.actionButtons)
				if (self.state.actionButtons[`action${feedback.options.buttonId}`] > 0) {
					return true
				} else {
					return false
				}
			},
		},
		actionPressed: {
			name: 'Action is pressed',
			type: 'boolean',
			label: 'is button pressed',
			defaultStyle: {
				bgcolor: combineRgb(255, 255, 64),
				color: combineRgb(0, 0, 0),
			},
			options: actionOptions.actionButton,
			callback: (feedback) => {
				console.log('Hello world!', feedback, arguments)
				console.log(self.state.actionButtons)
				if (self.state.actionButtons[`action${feedback.options.buttonId}`] === 1) {
					return true
				} else {
					return false
				}
			},
		},
		actionSuccess: {
			name: 'Action success',
			type: 'boolean',
			label: 'is button pressed',
			defaultStyle: {
				bgcolor: combineRgb(0, 0, 255),
				color: combineRgb(0, 0, 0),
			},
			options: actionOptions.actionButton,
			callback: (feedback) => {
				console.log('Hello world!', feedback, arguments)
				console.log(self.state.actionButtons)
				if (self.state.actionButtons[`action${feedback.options.buttonId}`] === 2) {
					return true
				} else {
					return false
				}
			},
		},
		actionFailed: {
			name: 'Action failed',
			type: 'boolean',
			label: 'is button pressed',
			defaultStyle: {
				bgcolor: combineRgb(0, 255, 0),
				color: combineRgb(0, 0, 0),
			},
			options: actionOptions.actionButton,
			callback: (feedback) => {
				console.log('Hello world!', feedback, arguments)
				console.log(self.state.actionButtons)
				if (self.state.actionButtons[`action${feedback.options.buttonId}`] === -1) {
					return true
				} else {
					return false
				}
			},
		},
		toggleEnabled: {
			name: 'Toggle disabled',
			type: 'boolean',
			label: 'Is toggle disabled',
			defaultStyle: {
				bgcolor: combineRgb(255, 0, 0),
				color: combineRgb(0, 0, 0),
			},
			options: actionOptions.actionButton,
			callback: (feedback) => {
				console.log('Hello world!', feedback, arguments)
				console.log(self.state.toggleButtons)
				if (self.state.toggleButtons[`toggle${feedback.options.buttonId}`] == 0) {
					return true
				} else {
					return false
				}
			},
		},
		toggleToggled: {
			name: 'Toggle toggled',
			type: 'boolean',
			label: 'Is toggle toggled',
			defaultStyle: {
				bgcolor: combineRgb(0, 255, 0),
				color: combineRgb(0, 0, 0),
			},
			options: actionOptions.actionButton,
			callback: (feedback) => {
				console.log('Hello world!', feedback, arguments)
				console.log(self.state.toggleButtons)
				if (self.state.toggleButtons[`toggle${feedback.options.buttonId}`] === 2) {
					return true
				} else {
					return false
				}
			},
		},
	})
}
