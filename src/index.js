"use strict";

const { InstanceBase, Regex, runEntrypoint, InstanceStatus } = require('@companion-module/base')
const { ApiClient } = require('./api.js')
const { configFields } = require('./config')
const UpgradeScripts = require('./upgrades')
const { UpdateActions } = require('./actions')
const UpdateFeedbacks = require('./feedbacks')
const { UpdateVariableDefinitions } = require('./variables')
const { initialState } = require('./state')

class ModuleInstance extends InstanceBase {
	constructor(internal) {
		console.log("init twebcast")
		super(internal)
	}

	async init(config) {
		this.state = initialState
		this.configure(config)
		
		
    	
		
		
	}
	// When module gets deleted
	async destroy() {
		this.log('debug', 'destroy')
	}



	async configUpdated(config) {
		await this.configure(config)
  
  	}

	async configure(config) {
		this.log("info", JSON.stringify(config))
		this.updateStatus(InstanceStatus.Ok)
		this.log('info', 'Twebcast module initiating')
		this.config = config
		// carry out actions when the configuration is updated 
		this.apiClient = new ApiClient(config)
	
		this.log("info", this.apiClient.apiKey)
	
		try {
			this.updateVariableDefinitions(this)
			await this.apiClient.init(this)	
			this.updateActions(this)
			this.updateFeedbacks(this)
			
			//state and loadPresets(this)


		} catch (error) {
			this.updateStatus(InstanceStatus.BadConfig)
			if (error instanceof Error) {
			this.log('error', error.message)
			}
		}
	
	}
	
	logging(msg) {
		this.log('info', msg)
	}

	// Return config fields for web config
	getConfigFields() {
    return configFields()
	}

	updateActions() {
		UpdateActions(this)
	}

	updateFeedbacks() {
		UpdateFeedbacks(this)
	}

	updateVariableDefinitions() {
		UpdateVariableDefinitions(this)
	}
}

runEntrypoint(ModuleInstance, UpgradeScripts)
