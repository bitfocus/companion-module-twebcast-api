const { updateTrackState, updateButtonState } = require('./state')

let actionOptions = {
	eventId: [{
		id: 'eventId',
		type: 'textinput',
		label: "Event ID",
		default: '',
	}],
	actionButton: [{
		id: 'buttonId',
		type: 'number',
		label: 'Action Button',
		default: 1,
		min: 1,
		max: 3,
		range: true,
	}]
}





function UpdateActions (instance) {
	let actions = {
		action: {
			name: 'Run action',
			options: actionOptions.actionButton,
			callback: async (action) => {
				try {
					console.log("test", action, )
					
					const options = {
						path: `${instance.apiClient.pathFromFeature('action')}/action${action.options.buttonId}`,
					}	
					updateButtonState.call(instance, {eventAction: [{action1: 1}]})
					console.log(options)
					const res = await instance.apiClient.put(options)
					updateButtonState.call(instance, {eventAction: [{action1: res.success ? 2 : -1}]})
					console.log(res)
					setTimeout(() => {
						updateButtonState.call(instance, {eventAction: [{action1: true}]})
					}, 1000);
					return true
				} catch (error) {
					console.log("unable to do things", error)
					return false
				}
				
				
				
			},
		},
		toggle: {
			name: 'Toggle button',
			options: actionOptions.actionButton,
			callback: async (action) => {
				try {
					console.log("test", action, )
					
					const options = {
						path: `${instance.apiClient.pathFromFeature('action')}/toggle${action.options.buttonId}`,
					}	
					//updateButtonState.call(instance, {eventAction: [{action1: 1}]})
					//console.log(options)
					const res = await instance.apiClient.put(options)
					updateButtonState.call(instance, res)
					console.log(res)
					setTimeout(() => {
					//	updateButtonState.call(instance, {eventAction: [{action1: true}]})
					}, 1000);
					return true
				} catch (error) {
					console.log("unable to do things", error)
					return false
				}
				
				
				
			},
		},
		
	}
	
	instance.setActionDefinitions(actions)
}

module.exports = {
	UpdateActions,
	actionOptions,
}