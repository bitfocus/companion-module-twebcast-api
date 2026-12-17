
const variableType = {
	eventId: 'eventId',
	projectName: 'projectName',
	tracks: 'tracks',
	
	mainTrackId: 'mainTrackId',
	mainTrackSlot: 'mainTrackSlot',
	mainTrackSlotName: 'mainTrackSlotName',
	nbrParticipants: 'nbrParticipants',
	selectedScreenId: 'selectedScreenId',
	selectedScreenName: 'selectedScreenName',


	currentTrackId: 'currentTrackId',
	currentTrackName: 'currentTrackName',
	currentTrackSlots: 'currentTrackSlots',
	currentTrackType: 'currentTrackType',
	currentTrackSlot: 'currentTrackSlot',
	currentTrackSlotName: 'currentTrackSlotName',
	
	
	action1Enabled: 'action1Enabled',
	action2Enabled: 'action2Enabled',
	action3Enabled: 'action3Enabled',
	toggle1Enabled: 'toggle1Enabled',
	toggle2Enabled: 'toggle2Enabled',
	toggle3Enabled: 'toggle3Enabled',
	toggle1Toggled: 'toggle1Toggled',
	toggle2Toggled: 'toggle2Toggled',
	toggle3Toggled: 'toggle3Toggled',

	
  }
  
  
  const variables = [
	{ variableId: variableType.eventId, name: 'Event ID' },
	{ variableId: variableType.projectName, name: 'Project Name' },
	{ variableId: variableType.tracks, name: 'Total tracks info' },
  
	{ variableId: variableType.mainTrackId, name: 'Main track ID' },
	{ variableId: variableType.mainTrackSlot, name: 'Current project slot' },
	{ variableId: variableType.mainTrackSlotName, name: 'Current project slot name' },
	{ variableId: variableType.nbrParticipants, name: 'Participants online' },
	{ variableId: variableType.selectedScreenId, name: 'Selected screen ID' },
	{ variableId: variableType.selectedScreenName, name: 'Selected screen name' },
	
	
	{ variableId: variableType.currentTrackId, name: 'Current track id' },
	{ variableId: variableType.currentTrackName, name: 'Current track name' },
	{ variableId: variableType.currentTrackType, name: 'Current track type' },
	{ variableId: variableType.currentTrackSlot, name: 'Current track current slot' },
	{ variableId: variableType.currentTrackSlotName, name: 'Current track current slot name' },
	{ variableId: variableType.currentTrackSlots, name: 'Current track slots' },

	{ variableId: variableType.action1Enabled, name: 'Action 1 enabled' },
	{ variableId: variableType.action2Enabled, name: 'Action 2 enabled' },
	{ variableId: variableType.action3Enabled, name: 'Action 3 enabled' },
	{ variableId: variableType.toggle1Enabled, name: 'Toggle 1 enabled' },
	{ variableId: variableType.toggle2Enabled, name: 'Toggle 2 enabled' },
	{ variableId: variableType.toggle3Enabled, name: 'Toggle 3 enabled' },
	{ variableId: variableType.toggle1Toggled, name: 'Toggle 1 toggled' },
	{ variableId: variableType.toggle2Toggled, name: 'Toggle 2 toggled' },
	{ variableId: variableType.toggle3Toggled, name: 'Toggle 3 toggled' },
	

  ]
  
 
  const UpdateVariableDefinitions = (instance) => {
	instance.setVariableDefinitions(variables)
  }

  module.exports = {
	UpdateVariableDefinitions,
	variableType
  }