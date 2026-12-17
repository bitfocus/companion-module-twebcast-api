const { variableType } = require('./variables')

const initialState = {
    tracks: {},
    currentTrack: null,
    eventId: null,
    projectName: '',
    mainTrackId: null,
    currentTrackId: null,
    selectedScreenId: null,
    actionButtons: {action1: false, action2: false, action3: false},
    toggleButtons: {toggle1: 0, toggle2: 0, toggle3: 0},
    nbrParticipants: 0,
    emeetingRunning: false,

}

function updateTrackState (newState) {
    const instance = this
    //reduce tracks to relevant tracks object
    const updatedTracks = newState.reduce((trackData, track) => {
        //a valid track is a screen track or the main participant track
        if (track.type != 'participant' || track.isMain) {
            trackData[track.id] = track
        }
        return trackData
    }, {})

    //merge existing state with new, since new might not be complete
    const updatedState = {
        ...instance.state.tracks,
        ...updatedTracks
    }

    //update the tracks state 
    instance.state.tracks = updatedState

    //review all tracks and update state 
    Object.values(updatedState).forEach(track => {
        //push track to main track and current track respectively
        console.log("track", track)
        if (track.type == 'participant') {
            instance.state.mainTrackId = track.id
            if (!instance.state.currentTrackId) {
                instance.state.currentTrackId = track.id
            }
        } else {
            if (!instance.state.selectedScreenId && track.isMain) {
                instance.state.selectedScreenId = track.id
            }

        }
    })
        

    

    
    const mainTrack = updatedState[instance.state.mainTrackId]
    const currentTrack = updatedState[instance.state.currentTrackId]
    
    //update all variables based on the updated track state 
    instance.setVariableValues({
        [variableType.mainTrackId]: mainTrack.id,
        [variableType.mainTrackSlot]: mainTrack.slot,
        [variableType.mainTrackSlotName]: mainTrack.slots.find(slot => slot.id == mainTrack.slot)?.name || mainTrack.slot,
        [variableType.selectedScreenId]: instance.state.selectedScreenId,
        [variableType.selectedScreenName]: updatedTracks[instance.state.selectedScreenId].name,
        [variableType.currentTrackId]: currentTrack.id,
        [variableType.currentTrackName]: currentTrack.name,
        [variableType.currentTrackType]: currentTrack.type,
        [variableType.currentTrackSlot]: currentTrack.slot,
        [variableType.currentTrackSlotName]: currentTrack.slots.find(slot => slot.id == currentTrack.slot)?.name || currentTrack.slot,
        [variableType.currentTrackSlots]: currentTrack.slots,

    })
   
    //run any feedbacks  
    /*instance.checkFeedbacks(
        feedbackType.blackoutEnabled,
        feedbackType.focusEnabled,
    )*/
}

function updateButtonState (newState) {
    const instance = this
console.log("new state", newState)
    newState.eventAction?.forEach(action => {
        console.log(action)
        let key = action; 
        let val = true;
        if (typeof action == 'object') {
            [key, val] = Object.entries(action)[0]
        }
        instance.state.actionButtons[key] = val
    })

    if (newState.eventToggle) {
        Object.keys(newState.eventToggle).forEach(toggle => {
            console.log("toggle state", toggle, toggle ? 2 : 1)
            instance.state.toggleButtons[toggle] = newState.eventToggle[toggle] ? 2 : 1
        })
    }

    if (newState.emeeting) {
        instance.state.emeetingRunning = newState.emeeting.running
    }

    instance.setVariableValues({
        [variableType.action1Enabled]: instance.state.actionButtons['action1'],
        [variableType.action2Enabled]: instance.state.actionButtons['action2'],
        [variableType.action3Enabled]: instance.state.actionButtons['action3'],
        [variableType.toggle1Enabled]: instance.state.toggleButtons['toggle1'] > 0 ? true: false,
        [variableType.toggle2Enabled]: instance.state.toggleButtons['toggle2'] > 0 ? true: false,
        [variableType.toggle3Enabled]: instance.state.toggleButtons['toggle3'] > 0 ? true: false,
        [variableType.toggle1Toggled]: instance.state.toggleButtons['toggle1'] > 1 ? true: false,
        [variableType.toggle2Toggled]: instance.state.toggleButtons['toggle2'] > 1 ? true: false,
        [variableType.toggle3Toggled]: instance.state.toggleButtons['toggle3'] > 1 ? true: false,
    })
    instance.checkFeedbacks('actionEnabled', 'actionPressed', 'actionSuccess', 'actionFailed', 'toggleEnabled', 'toggleToggled')
}

module.exports = {
    initialState,
    updateTrackState,
    updateButtonState,
}