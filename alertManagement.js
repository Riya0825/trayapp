// Alert management functions for preventing reappearing alerts

class AlertManager {
    constructor() {
        this.displayedAlerts = new Set();
        this.loadDisplayedAlerts();
    }

    // Load previously displayed alerts from storage
    loadDisplayedAlerts() {
        try {
            const fs = require('fs');
            const path = require('path');
            const configPath = path.join(__dirname, 'displayed_alerts.json');
            
            if (fs.existsSync(configPath)) {
                const data = fs.readFileSync(configPath, 'utf8');
                this.displayedAlerts = new Set(JSON.parse(data));
                console.log('Loaded displayed alerts:', this.displayedAlerts);
            }
        } catch (error) {
            console.error('Error loading displayed alerts:', error);
        }
    }

    // Save displayed alerts to storage
    saveDisplayedAlerts() {
        try {
            const fs = require('fs');
            const path = require('path');
            const configPath = path.join(__dirname, 'displayed_alerts.json');
            
            fs.writeFileSync(configPath, JSON.stringify([...this.displayedAlerts]), 'utf8');
            console.log('Saved displayed alerts:', this.displayedAlerts);
        } catch (error) {
            console.error('Error saving displayed alerts:', error);
        }
    }

    // Check if alert has been displayed
    isAlertDisplayed(alertId) {
        return this.displayedAlerts.has(alertId);
    }

    // Mark alert as displayed
    markAlertDisplayed(alertId) {
        this.displayedAlerts.add(alertId);
        this.saveDisplayedAlerts();
    }

    // Remove alert from displayed list
    removeAlertFromDisplayed(alertId) {
        this.displayedAlerts.delete(alertId);
        this.saveDisplayedAlerts();
    }

    // Clear all displayed alerts
    clearDisplayedAlerts() {
        this.displayedAlerts.clear();
        this.saveDisplayedAlerts();
    }
}

module.exports = AlertManager;
