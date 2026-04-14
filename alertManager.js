const { BrowserWindow, screen, ipcMain } = require('electron');
const axios = require('axios');
const path = require('path');
const sound = require("sound-play");
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const fs = require("fs");
const os = require('os');
const https = require('https');

const agent = new https.Agent({
    rejectUnauthorized: false,
});

let systemusername;
let systemhostname;

// Function to get the logon username
function getLogonUsername() {
    // Use config logon_name instead of system username
    const config = require('./config.json');
    systemusername = config.logon_name || 'alex'; // Default to 'alex' if not set
    console.log('Using configured username:', systemusername)
    return systemusername;  // Returns the configured logon username
}

function getLogonHostname() {
    systemhostname = os.hostname();
    console.log(systemhostname);
    return systemhostname;
}

getLogonUsername();
getLogonHostname();

class AlertManager {
    constructor() {
        this.openWindows = [];
        this.setupIpcHandlers();
    }

    setupIpcHandlers() {
        ipcMain.on('close-alert', () => {
            // Handle close alert for standard alerts
        });

        ipcMain.on('acknowledge-alert', (event, alertId) => {
            console.log('Alert acknowledged:', alertId);
        });

        ipcMain.on('ticker-close', (event, alertId) => {
            this.closeTickerAlert(alertId);
        });
    }

    append_open_windows(windowObj) {
        this.openWindows.push(windowObj);
    }

    get_open_windows() {
        return this.openWindows;
    }

    remove_from_open_windows(windowToRemove) {
        this.openWindows = this.openWindows.filter(w => w.window !== windowToRemove);
    }

    sendAlertDisplayedConfirmation(alert) {
        try {
            const config = require('./config.json');
            const axios = require('axios');
            const https = require('https');
            
            // Get alert ID and type
            let alertId = alert.alert_id;
            let alertType = alert.alert_type || 'regular';
            
            if (!alertId) {
                console.log('No alert ID found, skipping display confirmation');
                return;
            }
            
            // Send to backend
            const agent = new https.Agent({
                rejectUnauthorized: false
            });
            
            // Determine the correct endpoint and prepare request data based on alert type
            const apiUrl = alertType === 'ticker' 
                ? `${config.apiBaseUrl}/ticker_alert_displayed/`
                : `${config.apiBaseUrl}/alert_displayed/`;
            
            const requestData = alertType === 'ticker'
                ? {
                    alert_id: alertId,
                    username: config.logon_name
                }
                : {
                    alert_id: alertId,
                    alertType: alertType,
                    logonName: config.logon_name,
                    computerName: config.machine_name
                };
            console.log('Sending alert displayed to:', apiUrl);
            console.log('Request data:', requestData);
            
            axios.post(apiUrl, requestData, { httpsAgent: agent })
                .then(response => {
                    console.log('Alert displayed confirmation sent successfully:', response.data);
                })
                .catch(error => {
                    console.error('Error sending alert displayed confirmation:', error.message);
                    if (error.response) {
                        console.error('Response status:', error.response.status);
                        console.error('Response data:', error.response.data);
                    }
                });
                
        } catch (error) {
            console.error('Error in sendAlertDisplayedConfirmation:', error.message);
        }
    }

    showAlertOnScreen(alert) {
        console.log('showAlertOnScreen called with:', JSON.stringify(alert, null, 2));
        
        if (alert.alert_details) {
            console.log('Handling full alert response from server directly');
            // Extract type and handle directly avoiding HTTP request
            const alert_type = alert.alert_details.alert_type;
            if (alert_type == "TickerAlert") {
                this.CreateTickerAlert(alert, this.append_open_windows.bind(this), this.get_open_windows.bind(this), this.remove_from_open_windows.bind(this));
            } else {
                // Handle popup alerts directly with all functionality
                this.showPopupAlert(alert.alert_details);
            }
        } else if (alert.data && (alert.data.title || alert.data.text)) {
            console.log('Handling clean data alert from WebSocket');
            // Check if this is a ticker alert from WebSocket
            if (alert.data.alert_type === "ticker" || alert.data.alert_type_specific === "TickerAlert") {
                console.log('Ticker alert detected - routing to showTickerAlert');
                this.showTickerAlert(alert.data);
                return;
            } else {
                // Handle clean data from WebSocket
                this.showHtmlAlert(alert.data);
            }
        } else if (alert.title || alert.text) {
            console.log('Handling clean data alert');
            // Check if this is a ticker alert
            if (alert.alert_type === "ticker" || alert.alert_type_specific === "TickerAlert") {
                console.log('Ticker alert detected - routing to showTickerAlert');
                this.showTickerAlert(alert);
                return;
            } else {
                // Handle clean data alert
                this.showHtmlAlert(alert);
            }
        } else {
            console.log('Handling standard alert');
            // Handle standard alerts
            this.showStandardAlert(alert);
        }
    }

    showTickerAlert(alertData) {
        try {
            console.log('showTickerAlert called with:', JSON.stringify(alertData, null, 2));
            console.log('Alert data fields:', Object.keys(alertData));
            console.log('Alert ID:', alertData.alert_id || alertData.ticker_alert_id);
            console.log('Alert title:', alertData.title);
            console.log('Alert HTML content length:', alertData.html_content ? alertData.html_content.length : 0);
            
            // Convert WebSocket ticker alert data to the format expected by CreateTickerAlert
            const severity = alertData.severity || 'medium';
            const severityClass = `severity-${severity}`;
            
            const tickerAlertResponse = {
                alert_id: alertData.alert_id || alertData.ticker_alert_id,
                alert_details: {
                    alert_id: alertData.alert_id || alertData.ticker_alert_id,
                    alert_type: "TickerAlert",
                    title: alertData.title,
                    text: alertData.text,
                    html: alertData.html_content || `
                        <div class="ticker-alert-content">
                            <div class="ticker-alert-title">${alertData.title || 'Ticker Alert'}</div>
                            <div class="ticker-alert-message">${alertData.text || ''}</div>
                            <div class="ticker-alert-severity ${severityClass}">${severity}</div>
                        </div>
                    `,
                    auto_close: alertData.auto_close,
                    auto_close_time: alertData.auto_close_time,
                    position: alertData.position || "top",
                    cross_button: true, // Allow manual close for ticker alerts
                    speed: alertData.speed || "normal",
                    scroll_direction: alertData.scroll_direction || "left",
                    severity: severity,
                    high_priority: alertData.high_priority,
                    width: alertData.width,
                    height: alertData.height,
                    resizable: alertData.resizable,
                    fullscreen: alertData.fullscreen,
                    acknowledgement_required: alertData.acknowledgement_required
                }
            };
            
            console.log('Converted ticker alert data:', JSON.stringify(tickerAlertResponse, null, 2));
            
            // Call the existing CreateTickerAlert function
            this.CreateTickerAlert(
                tickerAlertResponse, 
                this.append_open_windows.bind(this), 
                this.get_open_windows.bind(this), 
                this.remove_from_open_windows.bind(this)
            );
            
        } catch (error) {
            console.error('Error in showTickerAlert:', error);
        }
    }

    showPopupAlert(alertDetails) {
        try {
            const config = require('./config.json');
            const axios = require('axios');
            const https = require('https');
            const path = require('path');
            const fs = require('fs');
            const { screen } = require('electron');
            
            // Extract alert details
            const html = alertDetails.html;
            const auto_close = alertDetails.auto_close;
            const auto_close_time = alertDetails.auto_close_time;
            const allow_manual_close = alertDetails.allow_manual_close;
            const alert_type = alertDetails.alert_type;
            const position = alertDetails.position;
            const screen_mode = alertDetails.fullscreen;
            const height = alertDetails.height;
            const width = alertDetails.width;
            const alertId = alertDetails.alert_id || alertDetails.id;
            const high_priority = alertDetails.high_priority;
            
            console.log("Popup Alert Height::: ", height);
            console.log("Popup Alert Width:::  ", width);
            
            // Convert percentages to pixels
            var screen_height = screen.getPrimaryDisplay().workAreaSize.height;
            var screen_width = screen.getPrimaryDisplay().workAreaSize.width;
            
            width = (width * screen_width) / 100;
            height = (height * screen_height) / 100;
            
            width = parseInt(width);
            height = parseInt(height);
            
            console.log("pixel width", width);
            console.log("pixel height", height);
            console.log("Auto Close time", auto_close_time);
            
            // Create new window
            const newWindow = new BrowserWindow({
                width: parseInt(width) || 800,
                height: parseInt(height) || 600,
                alwaysOnTop: true,
                frame: false,
                show: false,
                resizable: true,
                transparent: false,
                skipTaskbar: true,
                icon: path.join(__dirname, "../assets/img/download.png"),
                webPreferences: {
                    nodeIntegration: true,
                    contextIsolation: false,
                    backgroundThrottling: false,
                    devTools: true
                }
            });
            
            // Handle HTML content
            if (alert_type !== 'SurveyAlert') {
                const cssPath = path.join(__dirname, '/bootstrap.min.css');
                const cssContent = fs.readFileSync(cssPath, 'utf-8');
                const htmlContent = `
                <!DOCTYPE html>
                <html lang="en">
                <head>
                    <style>${cssContent}</style>
                </head>
                <body>
                    ${html}
                </body>
                </html>
                `;
                newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(htmlContent)}`);
            } else {
                newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);
            }
            
            // Sound and positioning
            newWindow.on('ready-to-show', () => {
                // Play sound
                const sound = require('./soundManager');
                sound.play("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\sounds\\2.mp3");
                
                newWindow.show();
                
                // Set position
                const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
                const openWindows = this.get_open_windows();
                const samePositionWindows = openWindows.filter(window => window.position === position);
                
                let xOffset = 0, yOffset = 0;
                
                switch (position) {
                    case "top-left":
                        if (samePositionWindows.length === 0) {
                            newWindow.setPosition(0, 0);
                        } else {
                            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
                            const lastBounds = lastWindow.window.getBounds();
                            xOffset = lastBounds.x + 20;
                            yOffset = lastBounds.y + 20;
                            if (xOffset + width > screenWidth) xOffset = 0;
                            if (yOffset + height > screenHeight) yOffset = 0;
                            newWindow.setPosition(xOffset, yOffset);
                        }
                        break;
                    case "top-right":
                        if (samePositionWindows.length === 0) {
                            newWindow.setPosition(screenWidth - width, 0);
                        } else {
                            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
                            const lastBounds = lastWindow.window.getBounds();
                            xOffset = lastBounds.x - 20;
                            yOffset = lastBounds.y + 20;
                            if (xOffset < 0) xOffset = screenWidth - width;
                            if (yOffset + height > screenHeight) yOffset = 0;
                            newWindow.setPosition(xOffset, yOffset);
                        }
                        break;
                    case "bottom-left":
                        if (samePositionWindows.length === 0) {
                            newWindow.setPosition(0, screenHeight - height);
                        } else {
                            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
                            const lastBounds = lastWindow.window.getBounds();
                            xOffset = lastBounds.x + 20;
                            yOffset = lastBounds.y - 20;
                            if (xOffset + width > screenWidth) xOffset = 0;
                            if (yOffset < 0) yOffset = screenHeight - height;
                            newWindow.setPosition(xOffset, yOffset);
                        }
                        break;
                    case "bottom-right":
                        if (samePositionWindows.length === 0) {
                            newWindow.setPosition(screenWidth - width, screenHeight - height);
                        } else {
                            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
                            const lastBounds = lastWindow.window.getBounds();
                            xOffset = lastBounds.x - 20;
                            yOffset = lastBounds.y - 20;
                            if (xOffset < 0) xOffset = screenWidth - width;
                            if (yOffset < 0) yOffset = screenHeight - height;
                            newWindow.setPosition(xOffset, yOffset);
                        }
                        break;
                    case "center":
                        if (samePositionWindows.length === 0) {
                            newWindow.center();
                        } else {
                            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
                            const lastBounds = lastWindow.window.getBounds();
                            xOffset = lastBounds.x + 20;
                            yOffset = lastBounds.y + 20;
                            if (xOffset + width > screenWidth) xOffset = (screenWidth - width) / 2;
                            if (yOffset + height > screenHeight) yOffset = (screenHeight - height) / 2;
                            newWindow.setPosition(xOffset, yOffset);
                        }
                        break;
                    default:
                        newWindow.center();
                }
            });
            
            // Window close handler
            newWindow.on("closed", () => {
                console.log("Popup alert closed manually");
                this.remove_from_open_windows(newWindow);
            });
            
            // High priority setting
            if (high_priority) {
                newWindow.setAlwaysOnTop(true, 'normal');
            }
            
            // Auto-close functionality
            if (auto_close) {
                setTimeout(async () => {
                    if (newWindow.isDestroyed()) {
                        return;
                    } else {
                        this.remove_from_open_windows(newWindow);
                        newWindow.close();
                    }
                }, auto_close_time * 1000);
            }
            
            // Add to open windows list
            this.append_open_windows({
                window: newWindow,
                alertId: alertId,
                screen_mode: screen_mode,
                position: position,
                alert_type: alert_type,
            });
            
            // Send alert displayed confirmation
            this.sendAlertDisplayedConfirmation({
                alert_id: alertId,
                alert_type: alert_type
            });
            
        } catch (error) {
            console.error('Error in showPopupAlert function:', error);
        }
    }

    showHtmlAlert(alert) {
        // Close any existing standard alert window
        if (this.alertWindow && !this.alertWindow.isDestroyed()) {
            this.alertWindow.close();
            this.alertWindow = null;
        }

        // Extract dimensions from alert data and convert percentages to pixels
        const { screen } = require('electron');
        const primaryDisplay = screen.getPrimaryDisplay();
        const { width: screenWidth, height: screenHeight } = primaryDisplay.workAreaSize;
        
        // Convert percentage to actual pixels
        let alertWidth, alertHeight;
        
        if (typeof alert.width === 'number' && alert.width < 100) {
            // If width is less than 100, treat as percentage
            alertWidth = Math.round((alert.width / 100) * screenWidth);
        } else {
            // Otherwise treat as pixels or use default
            alertWidth = alert.width || 800;
        }
        
        if (typeof alert.height === 'number' && alert.height < 100) {
            // If height is less than 100, treat as percentage
            alertHeight = Math.round((alert.height / 100) * screenHeight);
        } else {
            // Otherwise treat as pixels or use default
            alertHeight = alert.height || 600;
        }
        
        console.log(`Screen dimensions: ${screenWidth}x${screenHeight}`);
        console.log(`Alert dimensions: ${alert.width}% x ${alert.height}% = ${alertWidth}x${alertHeight} pixels`);
        // Create new window for HTML content with custom dimensions
        const htmlAlertWindow = new BrowserWindow({
            width: alertWidth,
            height: alertHeight,
            resizable: true,
            fullscreenable: false,
            alwaysOnTop: true,
            frame: false,
            transparent: true,
            skipTaskbar: false,
            webPreferences: {
                nodeIntegration: true,
                contextIsolation: false
            }
        });

        // Clean text function to remove corrupted characters
        function cleanText(text) {
            return text.replace(/[^\x20-\x7E]/g, '').trim();
        }
        
        // Debug: Log all alert fields to find corrupted content
        console.log("DEBUG - Alert fields:");
        console.log("alert.title:", alert.title);
        console.log("alert.text:", alert.text);
        console.log("alert.message:", alert.message);
        console.log("alert.html_content:", alert.html_content);
        
        // Extract clean data from alert (don't trust raw HTML)
        const title = cleanText(alert.title || 'Alert');
        const message = cleanText(alert.text || alert.message || '');
        const severity = alert.severity || 'medium';
        
        console.log("CLEANED - title:", title);
        console.log("CLEANED - message:", message);
        console.log("SEVERITY:", severity);
        console.log("ICON:", alert.icon);
        console.log("HTML CONTENT:", alert.html_content ? alert.html_content.substring(0, 200) + "..." : "None");
        
        // Extract image_prompt and construct image path with robust resolution
        const imagePrompt = alert.image_prompt || '';
        const iconPath = alert.icon || '';
        const fs = require('fs');
        const path = require('path');
        const { app } = require('electron');
        
        // Use the configurable paths
        const config = require('./config.json');
        const imagesBasePath = path.join(__dirname, config.publicImagesPath, 'images');
        const iconsBasePath = path.join(__dirname, config.iconsPath);
        
        // Resolve icon path - handle both relative and absolute paths
        let resolvedIconPath = '';
        let foundIconsDir = '';
        if (iconPath) {
            if (iconPath.startsWith('/')) {
                // Try to find the icons directory first using configurable path
                const possibleIconDirs = [
                    iconsBasePath,
                    path.join(__dirname, config.publicImagesPath, 'icons'),
                    path.join(__dirname, 'icons')
                ];
                
                for (const dir of possibleIconDirs) {
                    if (fs.existsSync(dir)) {
                        foundIconsDir = dir;
                        break;
                    }
                }
                
                if (foundIconsDir) {
                    resolvedIconPath = path.join(foundIconsDir, path.basename(iconPath));
                } else {
                    // Fallback to configurable icons path
                    resolvedIconPath = path.join(iconsBasePath, iconPath);
                }
            } else {
                // Already absolute path or URL
                resolvedIconPath = iconPath;
            }
        }
        
        const fullImagePath = imagePrompt 
            ? path.join(imagesBasePath, imagePrompt)
            : '';
        
        let imagePath = '';
        
        // Debug logging
        console.log("Image loading debug:");
        console.log("image_prompt:", imagePrompt);
        console.log("imagesBasePath:", imagesBasePath);
        console.log("Icon loading debug:");
        console.log("iconPath:", iconPath);
        console.log("resolvedIconPath:", resolvedIconPath);
        console.log("fullImagePath:", fullImagePath);
        
        // Check if icon file exists and convert to data URI
        let iconDataUri = '';
        if (resolvedIconPath) {
            const iconExists = fs.existsSync(resolvedIconPath);
            console.log("Icon file exists:", iconExists);
            if (iconExists) {
                // Convert icon to data URI to bypass file:// restrictions
                try {
                    const iconBuffer = fs.readFileSync(resolvedIconPath);
                    const base64Icon = iconBuffer.toString('base64');
                    const iconMimeType = 'image/png'; // PNG format for icons
                    iconDataUri = `data:${iconMimeType};base64,${base64Icon}`;
                    console.log("Icon converted to data URI, size:", iconBuffer.length, "bytes");
                } catch (err) {
                    console.error("Error converting icon to data URI:", err);
                    iconDataUri = '';
                }
            } else {
                console.log("Icon file NOT found at:", resolvedIconPath);
                // Try alternative paths using configurable paths
                const alternativePaths = [
                    path.join(iconsBasePath, path.basename(iconPath)),
                    path.join(__dirname, config.publicImagesPath, 'icons', path.basename(iconPath)),
                    path.join(__dirname, 'icons', path.basename(iconPath))
                ];
                console.log("Trying alternative paths:");
                alternativePaths.forEach(altPath => {
                    const exists = fs.existsSync(altPath);
                    console.log("  ", altPath, ":", exists ? "EXISTS" : "NOT FOUND");
                    if (exists) {
                        resolvedIconPath = altPath;
                        console.log("Using alternative icon path:", resolvedIconPath);
                        // Try converting the alternative path
                        try {
                            const iconBuffer = fs.readFileSync(resolvedIconPath);
                            const base64Icon = iconBuffer.toString('base64');
                            const iconMimeType = 'image/png';
                            iconDataUri = `data:${iconMimeType};base64,${base64Icon}`;
                            console.log("Alternative icon converted to data URI, size:", iconBuffer.length, "bytes");
                        } catch (err) {
                            console.error("Error converting alternative icon to data URI:", err);
                        }
                    }
                });
            }
        }
        
        // Check if directory exists
        if (fs.existsSync(imagesBasePath)) {
            console.log("Directory exists:", imagesBasePath);
            // List files in directory
            try {
                const files = fs.readdirSync(imagesBasePath);
                console.log("Files in directory:", files);
            } catch (err) {
                console.error("Error reading directory:", err);
            }
        }
        
        // Check icons directory using configurable path
        console.log("Icons directory:", iconsBasePath);
        if (fs.existsSync(iconsBasePath)) {
            console.log("Icons directory exists!");
            try {
                const iconFiles = fs.readdirSync(iconsBasePath);
                console.log("Files in icons directory:", iconFiles);
            } catch (err) {
                console.error("Error reading icons directory:", err);
            }
        } else {
            console.log("Icons directory NOT found at:", iconsBasePath);
            // Try other possible locations using configurable paths
            const possibleIconDirs = [
                iconsBasePath,
                path.join(__dirname, config.publicImagesPath, 'icons'),
                path.join(__dirname, 'icons')
            ];
            possibleIconDirs.forEach(dir => {
                if (fs.existsSync(dir)) {
                    console.log("Found icons directory at:", dir);
                    try {
                        const files = fs.readdirSync(dir);
                        console.log("Files in", dir, ":", files);
                    } catch (err) {
                        console.error("Error reading", dir, ":", err);
                    }
                }
            });
        }
        
        // Convert background image to data URI with size limits
        if (imagePrompt && fs.existsSync(fullImagePath)) {
            // Convert image to data URI to bypass file:// restrictions
            try {
                const imageBuffer = fs.readFileSync(fullImagePath);
                console.log("Original image size:", imageBuffer.length, "bytes");
                
                // Skip conversion if image is too large (>500KB)
                if (imageBuffer.length > 500 * 1024) {
                    console.warn("Image too large for data URI conversion:", imageBuffer.length, "bytes - skipping background");
                    imagePath = '';
                } else {
                    const base64Image = imageBuffer.toString('base64');
                    // Detect original MIME type from file extension
                    const extension = path.extname(imagePrompt).toLowerCase();
                    let mimeType = 'image/png'; // default
                    if (extension === '.avif') {
                        mimeType = 'image/avif';
                    } else if (extension === '.jpg' || extension === '.jpeg') {
                        mimeType = 'image/jpeg';
                    } else if (extension === '.png') {
                        mimeType = 'image/png';
                    }
                    imagePath = `data:${mimeType};base64,${base64Image}`;
                    console.log("Image converted to data URI, format:", mimeType, "size:", imageBuffer.length, "bytes");
                }
            } catch (err) {
                console.error("Error converting image to data URI:", err);
                imagePath = '';
            }
        } else {
            console.warn("Image NOT found:", fullImagePath);
            imagePath = '';
        }
        
        // Get severity color
        const severityColors = {
            'low': '#22c55e',
            'medium': '#eab308', 
            'high': '#ef4444',
            'critical': '#dc2626'
        };
        const severityColor = severityColors[severity] || severityColors.medium;
        
        console.log("SEVERITY COLOR:", severityColor);
        console.log("FULL ALERT OBJECT:", JSON.stringify(alert, null, 2));
        
        // Create clean, simple HTML
        const simpleHtml = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline';">
    <title>${title}</title>
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body, html {
            width: 100%; height: 100%;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
            background: #1f2937;
            overflow: hidden;
        }
        .alert-container {
            width: 100%; height: 100%;
            background: #1f2937;
            display: flex;
            flex-direction: column;
            position: relative;
        }
        .background-image {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            z-index: 1;
            filter: blur(3px);
        }
        .alert-header {
            background: ${severityColor};
            color: white;
            padding: 12px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            -webkit-app-region: drag;
            font-weight: bold;
            z-index: 10;
            position: relative;
        }
        .alert-header span:first-child {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .alert-header span:last-child {
            -webkit-app-region: no-drag;
            cursor: pointer;
            font-size: 20px;
            padding: 0 8px;
        }
        .alert-body {
            flex: 1;
            padding: 20px;
            color: white;
            overflow: auto;
            z-index: 10;
            position: relative;
        }
        .alert-title {
            font-size: 18px;
            font-weight: bold;
            margin-bottom: 15px;
        }
        .alert-message {
            font-size: 14px;
            line-height: 1.5;
        }
    </style>
</head>
<body>
    <div class="alert-container">
        ${imagePath ? `<img src="${imagePath}" class="background-image" />` : ''}
        <div class="alert-header">
            <span>
                ${iconDataUri ? `<img src="${iconDataUri}" style="width: 16px; height: 16px;">` : ''}
                ${severity ? severity.toUpperCase() : 'ALERT'}
            </span>
            <span onclick="window.close()">×</span>
        </div>
        <div class="alert-body">
            <div class="alert-title">${title}</div>
            <div class="alert-message">${message}</div>
        </div>
    </div>
</body>
</html>`;
        
// Apply position logic to HTML alert window with multiple alert handling
console.log("POSITION RECEIVED:", alert.position);
console.log("ALERT TYPE:", alert.alert_details?.alert_type);
console.log("ALERT TYPE:", alert.alert_details?.alert_type);

// Get existing open windows for positioning
const openWindows = this.get_open_windows();
const samePositionWindows = openWindows.filter(window => window.position === alert.position);

console.log(`Found ${samePositionWindows.length} existing windows at position: ${alert.position}`);

let xOffset = 0, yOffset = 0;

switch (alert.position) {
    case "top-left":
        if (samePositionWindows.length === 0) {
            htmlAlertWindow.setPosition(0, 0);
        } else {
            // Stack diagonally from top-left
            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
            const lastBounds = lastWindow.window.getBounds();
            xOffset = lastBounds.x + 20;
            yOffset = lastBounds.y + 20;
            
            // Reset to 0,0 if going beyond screen
            if (xOffset + alertWidth > screenWidth) xOffset = 0;
            if (yOffset + alertHeight > screenHeight) yOffset = 0;
            
            htmlAlertWindow.setPosition(xOffset, yOffset);
        }
        break;
    case "top-right":
        if (samePositionWindows.length === 0) {
            htmlAlertWindow.setPosition(screenWidth - alertWidth, 0);
        } else {
            // Stack diagonally from top-right
            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
            const lastBounds = lastWindow.window.getBounds();
            xOffset = lastBounds.x - 20;
            yOffset = lastBounds.y + 20;
            
            // Reset to right edge if going beyond screen
            if (xOffset < 0) xOffset = screenWidth - alertWidth;
            if (yOffset + alertHeight > screenHeight) yOffset = 0;
            
            htmlAlertWindow.setPosition(xOffset, yOffset);
        }
        break;
    case "bottom-left":
        if (samePositionWindows.length === 0) {
            htmlAlertWindow.setPosition(0, screenHeight - alertHeight);
        } else {
            // Stack diagonally from bottom-left
            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
            const lastBounds = lastWindow.window.getBounds();
            xOffset = lastBounds.x + 20;
            yOffset = lastBounds.y - 20;
            
            // Reset to bottom-left if going beyond screen
            if (xOffset + alertWidth > screenWidth) xOffset = 0;
            if (yOffset < 0) yOffset = screenHeight - alertHeight;
            
            htmlAlertWindow.setPosition(xOffset, yOffset);
        }
        break;
    case "bottom-right":
        if (samePositionWindows.length === 0) {
            htmlAlertWindow.setPosition(screenWidth - alertWidth, screenHeight - alertHeight);
        } else {
            // Stack diagonally from bottom-right
            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
            const lastBounds = lastWindow.window.getBounds();
            xOffset = lastBounds.x - 20;
            yOffset = lastBounds.y - 20;
            
            // Reset to bottom-right if going beyond screen
            if (xOffset < 0) xOffset = screenWidth - alertWidth;
            if (yOffset < 0) yOffset = screenHeight - alertHeight;
            
            htmlAlertWindow.setPosition(xOffset, yOffset);
        }
        break;
    case "center":
        if (samePositionWindows.length === 0) {
            htmlAlertWindow.center();
        } else {
            // Stack diagonally from center
            const lastWindow = samePositionWindows[samePositionWindows.length - 1];
            const lastBounds = lastWindow.window.getBounds();
            xOffset = lastBounds.x + 20;
            yOffset = lastBounds.y + 20;
            
            // Reset to center if going beyond screen
            if (xOffset + alertWidth > screenWidth) xOffset = (screenWidth - alertWidth) / 2;
            if (yOffset + alertHeight > screenHeight) yOffset = (screenHeight - alertHeight) / 2;
            
            htmlAlertWindow.setPosition(xOffset, yOffset);
        }
        break;
    default:
        htmlAlertWindow.center();
        break;
}
        
        console.log("HTML Alert positioned at:", alert.position);
        
        // Load the simplified HTML content
        htmlAlertWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(simpleHtml)}`);
        
        // Show the window after loading
        htmlAlertWindow.show();
        htmlAlertWindow.focus();
        
        console.log("Alert displayed with HTML:", alert.title);
        console.log("Alert dimensions:", `${alertWidth}x${alertHeight}`);
        console.log("Window shown and focused");
        
        // Add window to open windows list for tracking
        this.append_open_windows({
            window: htmlAlertWindow,
            alertId: alert.alert_id || alert.delivery_id,
            position: alert.position || 'center',
            alert_type: alert.alert_type || 'html'
        });

        // Send alert displayed confirmation to backend
        this.sendAlertDisplayedConfirmation(alert);
        
        // Add window close event handler for proper cleanup
        htmlAlertWindow.on('closed', () => {
            console.log('HTML alert window closed');
            this.remove_from_open_windows(htmlAlertWindow);
        });

        // Auto-close for critical alerts after 30 seconds
        if (alert.severity && alert.severity.toLowerCase() === 'critical') {
            setTimeout(() => {
                if (!htmlAlertWindow.isDestroyed()) {
                    htmlAlertWindow.close();
                }
            }, 30000);
        }
    }

    showStandardAlert(alert) {
        console.log('🚨 showStandardAlert called with:', JSON.stringify(alert, null, 2));
        
        // Create alert window if it doesn't exist
        if (!this.alertWindow || this.alertWindow.isDestroyed()) {
            console.log('🔧 Creating new alert window');
            this.createAlertWindow();
        }
        
        // Send alert data to renderer process
        console.log('📤 Sending alert data to renderer');
        this.alertWindow.webContents.send('new-alert', alert);
        
        // Show and focus the window
        console.log('👁️ Showing alert window');
        this.alertWindow.show();
        this.alertWindow.focus();
    }

    createAlertWindow() {
        console.log('🏗️ createAlertWindow called');
        const { width, height } = screen.getPrimaryDisplay().workAreaSize;
        
        this.alertWindow = new BrowserWindow({
            width: 450,
            height: 300,
            x: width - 500,
            y: 50,
            resizable: false,
            fullscreenable: false,
            alwaysOnTop: true,
            frame: false,
            transparent: true,
            skipTaskbar: true,
            webPreferences: {
                nodeIntegration: true,
                contextIsolation: false
            }
        });

        console.log('📂 Loading index.html into alert window');
        this.alertWindow.loadFile('index.html');
        this.alertWindow.setMenuBarVisibility(false);

        this.alertWindow.on('closed', () => {
            console.log('🔒 Alert window closed');
            this.alertWindow = null;
        });
        
        this.alertWindow.webContents.on('did-finish-load', () => {
            console.log('✅ Alert window finished loading');
        });
        
        this.alertWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
            console.error('❌ Alert window failed to load:', errorCode, errorDescription);
        });
    }

    buildTickerWindowHtml(baseHtml, mergedText, alertIdForClose) {
        let updatedHTML = baseHtml.replace(
            /<p>(.*?)<\/p>/,
            `<p>${mergedText}</p>` 
        );

        updatedHTML = updatedHTML.replace(
            /onclick="close_alert\(\)"/,
            `onclick="close_alert(${alertIdForClose})"` 
        );

        return `
        ${updatedHTML}
        <script>
        const { ipcRenderer } = require('electron');

        function close_alert(alertId){
            ipcRenderer.send("ticker-close", alertId);
        }

        </script>
        `;
    }

    async retrive_alert(alert_id, append_open_windows, get_open_windows, remove_from_open_windows) {
        try {
            const response = await axios.get(
                `${this.config.apiBaseUrl}/client_history/${alert_id}/?logonName=${systemusername}`
            );

            const responseData = response.data;
            const fullResponse = responseData.data;

            const alert_type = fullResponse.alert_details.alert_type;
            if (alert_type == "TickerAlert") {
                this.CreateTickerAlert(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows);
            } else {
                this.createPopupWindow(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows);
            }
        } catch (error) {
            console.error('Error in retrieve alert function: ', error);
        }
    }

    async createPopupWindow(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows) {
        try {
            const html = fullResponse.alert_details.html;
            const auto_close = fullResponse.alert_details.auto_close;
            const auto_close_time = fullResponse.alert_details.auto_close_time;
            const allow_manual_close = fullResponse.alert_details.allow_manual_close;
            const alert_type = fullResponse.alert_details.alert_type;
            const position = fullResponse.alert_details.position;
            const screen_mode = fullResponse.alert_details.fullscreen;
            var height = fullResponse.alert_details.height;
            var width = fullResponse.alert_details.width;
            const alertId = fullResponse.alert_id;
            const high_priority = fullResponse.alert_details.high_priority;

            var screen_height = screen.getPrimaryDisplay().workAreaSize.height;
            var screen_width = screen.getPrimaryDisplay().workAreaSize.width;

            width = (width * screen_width) / 100;
            height = (height * screen_height) / 100;

            width = parseInt(width);
            height = parseInt(height);

            const newWindow = new BrowserWindow({
                width: parseInt(width) || 800,
                height: parseInt(height) || 600,
                alwaysOnTop: true,
                frame: false,
                show: false,
                resizable: true,
                transparent: false,
                skipTaskbar: true,
                webPreferences: {
                    nodeIntegration: true,
                    contextIsolation: false,
                    backgroundThrottling: false,
                    devTools: true
                }
            });

            var show_event_name = `Show ${alert_type}`;
            var close_event_name = `Closed ${alert_type}`;

            if (alert_type !== 'SurveyAlert') {
                const cssPath = path.join(__dirname, '/bootstrap.min.css');
                const cssContent = fs.readFileSync(cssPath, 'utf-8');

                const htmlContent = `
                <!DOCTYPE html>
                <html lang="en">
                <head>
                    <style>${cssContent}</style>
                </head>
                <body>
                    ${html}
                </body>
                </html>
                `;
                newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(htmlContent)}`);
            } else {
                newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);
            }

            newWindow.on('ready-to-show', () => {
                sound.play(path.join(__dirname, config.soundsPath, "2.mp3"));
                newWindow.show();
            });

            newWindow.on("closed", () => {
                console.log("Popup alert closed manually");
                remove_from_open_windows(newWindow);
            });

            if (high_priority) {
                newWindow.setAlwaysOnTop(true, 'normal');
            }

            if (auto_close) {
                setTimeout(async () => {
                    if (newWindow.isDestroyed()) {
                        return;
                    } else {
                        remove_from_open_windows(newWindow);
                        newWindow.close();
                    }
                }, auto_close_time * 1000);
            }

            // Position logic
            const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
            if (screen_mode === "window") {
                switch (position) {
                    case "top-left":
                        var all_windows = get_open_windows();
                        const top_left_windows = all_windows.filter(window => window.position == "top-left");
                        if (top_left_windows.length == 0) {
                            newWindow.setPosition(0, 0);
                        } else {
                            var last_top_left_window = top_left_windows[top_left_windows.length - 1];
                            const lastBounds = last_top_left_window.window.getBounds();
                            xOffsetTL = lastBounds.x + 20;
                            yOffsetTL = lastBounds.y + 20;
                            if (xOffsetTL + width > screenWidth) {
                                xOffsetTL = 0;
                            }
                            if (yOffsetTL + height > screenHeight) {
                                yOffsetTL = 0;
                            }
                            newWindow.setPosition(xOffsetTL, yOffsetTL);
                        }
                        break;
                    case "top-right":
                        var all_windows = get_open_windows();
                        const top_right_windows = all_windows.filter(window => window.position == "top-right");
                        if (top_right_windows.length == 0) {
                            newWindow.setPosition(screenWidth - width, 0);
                        } else {
                            var last_top_right_window = top_right_windows[top_right_windows.length - 1];
                            const lastBounds = last_top_right_window.window.getBounds();
                            xOffsetTR = lastBounds.x - 20;
                            yOffsetTR = lastBounds.y + 20;
                            if (xOffsetTR < 0) {
                                xOffsetTR = screenWidth - width;
                            }
                            if (yOffsetTR + height > screenHeight) {
                                yOffsetTR = 0;
                            }
                            newWindow.setPosition(xOffsetTR, yOffsetTR);
                        }
                        break;
                    case "bottom-left":
                        var all_windows = get_open_windows();
                        const bottom_left_windows = all_windows.filter(window => window.position == "bottom-left");
                        if (bottom_left_windows.length == 0) {
                            newWindow.setPosition(0, screenHeight - height);
                        } else {
                            var last_bottom_left_window = bottom_left_windows[bottom_left_windows.length - 1];
                            const lastBounds = last_bottom_left_window.window.getBounds();
                            xOffsetBL = lastBounds.x + 20;
                            yOffsetBL = lastBounds.y - 20;
                            if (xOffsetBL + width > screenWidth) {
                                xOffsetBL = 0;
                            }
                            if (yOffsetBL < 0) {
                                yOffsetBL = screenHeight - height;
                            }
                            newWindow.setPosition(xOffsetBL, yOffsetBL);
                        }
                        break;
                    case "bottom-right":
                        var all_windows = get_open_windows();
                        const bottom_right_windows = all_windows.filter(window => window.position == "bottom-right");
                        if (bottom_right_windows.length == 0) {
                            newWindow.setPosition(screenWidth - width, screenHeight - height);
                        } else {
                            var last_bottom_right_window = bottom_right_windows[bottom_right_windows.length - 1];
                            const lastBounds = last_bottom_right_window.window.getBounds();
                            xOffsetBR = lastBounds.x - 20;
                            yOffsetBR = lastBounds.y - 20;
                            if (xOffsetBR < 0) {
                                xOffsetBR = screenWidth - width;
                            }
                            if (yOffsetBR < 0) {
                                yOffsetBR = screenHeight - height;
                            }
                            newWindow.setPosition(xOffsetBR, yOffsetBR);
                        }
                        break;
                    case "center":
                        var all_windows = get_open_windows();
                        const center_windows = all_windows.filter(window => window.position == "center");
                        if (center_windows.length == 0) {
                            newWindow.center();
                        } else {
                            var last_center_window = center_windows[center_windows.length - 1];
                            const lastBounds = last_center_window.window.getBounds();
                            xOffsetC = lastBounds.x + 20;
                            yOffsetC = lastBounds.y + 20;
                            if (xOffsetC + width > screenWidth) {
                                xOffsetC = 0;
                            }
                            if (yOffsetC + height > screenHeight) {
                                yOffsetC = 0;
                            }
                            newWindow.setPosition(xOffsetC, yOffsetC);
                        }
                        break;
                    default:
                        newWindow.center();
                }
            } else {
                newWindow.setFullScreen(true);
            }

            append_open_windows({
                window: newWindow,
                alertId: alertId,
                screen_mode: screen_mode,
                position: position,
                alert_type: alert_type,
            });
        } catch (error) {
            console.error('Error in createPopupWindow function: ', error);
        }
    }

    async CreateTickerAlert(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows) {
        try {
            console.log("Creating Ticker Alert");

            const config = require('./config.json');
            const alert_id = fullResponse.alert_id;
            const alert_details = fullResponse.alert_details;

            const html = alert_details.html;
            const auto_close = alert_details.auto_close;
            const auto_close_time = alert_details.auto_close_time;
            const alert_type = alert_details.alert_type;
            const position = alert_details.position;

            const width = screen.getPrimaryDisplay().workAreaSize.width;
            let height = (7 * screen.getPrimaryDisplay().workAreaSize.height) / 100;
            height = parseInt(height);

            const all_windows = get_open_windows();
            const ticker_windows = all_windows.filter(w => w.alert_type === "TickerAlert");

            const existingTicker = ticker_windows.find(
                w => w.position === position && !w.window.isDestroyed()
            );

            const crossButton = alert_details.cross_button;

            if (existingTicker) {
                existingTicker.contents.push({
                    alert_id: alert_id,
                    html: html,
                    has_close_button: crossButton
                });

                if (crossButton === true && existingTicker.has_close_button === false) {
                    existingTicker.base_html = html;
                    existingTicker.has_close_button = true;
                }

                const textArray = existingTicker.contents.map(item => {
                    const pMatch = item.html.match(/<p[^>]*>(.*?)<\/p>/i);
                    if (pMatch) return pMatch[1];
                    // Fallback: extract text from div or other tags
                    const textMatch = item.html.match(/>([^<]+)</);
                    if (textMatch) return textMatch[1].trim();
                    // Last resort: use entire HTML content
                    return item.html.replace(/<[^>]*>/g, '').trim();
                });

                const mergedText = textArray.join(" &nbsp;&nbsp; • &nbsp;&nbsp; ");
                const closeTargetId = existingTicker.contents[0].alert_id;
                const updatedHTML = this.buildTickerWindowHtml(existingTicker.base_html, mergedText, closeTargetId);

                existingTicker.window.loadURL(
                    `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`
                );
                
                // Send confirmation that ticker alert is displayed
                this.sendAlertDisplayedConfirmation({
                    alert_id: alert_id,
                    alert_type: 'ticker'
                });

                if (auto_close) {
                    setTimeout(() => {
                        this.removeTickerById(
                            position,
                            alert_id,
                            get_open_windows,
                            remove_from_open_windows
                        );
                    }, auto_close_time * 1000);
                }

                return;
            }

            const newWindow = new BrowserWindow({
                width: parseInt(width),
                height: parseInt(height),
                frame: false,
                resizable: true,
                skipTaskbar: true,
                thickFrame: false,
                webPreferences: {
                    nodeIntegration: true,
                    contextIsolation: false,
                    backgroundThrottling: false,
                    devTools: true
                }
            });

            // Extract text content more robustly
            let textContent = "";
            if (html) {
                const pMatch = html.match(/<p[^>]*>(.*?)<\/p>/i);
                if (pMatch) {
                    textContent = pMatch[1];
                } else {
                    // Fallback: extract text from div or other tags
                    const textMatch = html.match(/>([^<]+)</);
                    if (textMatch) {
                        textContent = textMatch[1].trim();
                    } else {
                        // Last resort: use the entire HTML content
                        textContent = html.replace(/<[^>]*>/g, '').trim();
                    }
                }
            }
            
            const injectedHTML = this.buildTickerWindowHtml(html, textContent, alert_id);

            newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(injectedHTML)}`);

            // Add CSS animations and scrolling functionality
            setTimeout(() => {
                newWindow.webContents.insertCSS(`
                    @keyframes ticker-scroll {
                        0% { transform: translateX(-100vw); }
                        100% { transform: translateX(0vw); }
                    }
                    
                    body {
                        margin: 0;
                        padding: 0;
                        overflow: hidden;
                        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                    }
                    
                    .ticker-container {
                        position: absolute;
                        width: 100vw;
                        height: 100vh;
                        display: flex;
                        align-items: center;
                        overflow: hidden;
                    }
                    
                    .ticker-content {
                        position: absolute;
                        left: 100%;
                        top: 50%;
                        transform: translateY(-50%);
                        white-space: nowrap;
                        animation: ticker-scroll 12s linear infinite;
                        will-change: transform;
                        z-index: 10;
                    }
                    
                    .ticker-text {
                        display: inline-block;
                        padding-left: 100%;
                        font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                        font-size: 18px;
                        font-weight: 600;
                        line-height: 1.4;
                        color: white;
                        text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
                        background: rgba(0,0,0,0.2);
                        padding: 8px 16px;
                        border-radius: 8px;
                        backdrop-filter: blur(10px);
                        border: 1px solid rgba(255,255,255,0.1);
                    }
                    
                    .ticker-alert-content {
                        padding: 12px 20px;
                        background: rgba(255,255,255,0.95);
                        border-radius: 12px;
                        box-shadow: 0 8px 32px rgba(0,0,0,0.1);
                        backdrop-filter: blur(10px);
                        border: 1px solid rgba(255,255,255,0.2);
                        margin: 0 20px;
                        min-width: 300px;
                    }
                    
                    .ticker-alert-title {
                        font-size: 20px;
                        font-weight: bold;
                        color: #333;
                        margin-bottom: 8px;
                    }
                    
                    .ticker-alert-message {
                        font-size: 16px;
                        color: #666;
                        line-height: 1.5;
                    }
                    
                    .ticker-alert-severity {
                        display: inline-block;
                        padding: 4px 8px;
                        border-radius: 4px;
                        font-size: 12px;
                        font-weight: bold;
                        margin-top: 8px;
                        text-transform: uppercase;
                    }
                    
                    .severity-low { background: #4CAF50; color: white; }
                    .severity-medium { background: #FF9800; color: white; }
                    .severity-high { background: #F44336; color: white; }
                    .severity-critical { background: #9C27B0; color: white; }
                `);
            }, 500); // Increased delay to ensure CSS is applied

            newWindow.on('ready-to-show', () => {
                sound.play(path.join(__dirname, config.soundsPath, "2.mp3"));
                newWindow.show();
                
                // Send confirmation that ticker alert is displayed
                this.sendAlertDisplayedConfirmation({
                    alert_id: alert_id,
                    alert_type: 'ticker'
                });
            });

            newWindow.on("closed", () => {
                console.log("Ticker alert closed manually");
                remove_from_open_windows(newWindow);
            });

            newWindow.setAlwaysOnTop(true, 'normal');

            let bottomPositionY;
            if (position === "bottom") {
                bottomPositionY = screen.getPrimaryDisplay().workAreaSize.height - height;
            } else {
                bottomPositionY = 0;
            }

            newWindow.setPosition(0, bottomPositionY);

            exec(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\newRegisterCode.exe"`);

            if (auto_close) {
                setTimeout(() => {
                    this.removeTickerById(
                        position,
                        alert_id,
                        get_open_windows,
                        remove_from_open_windows
                    );
                }, auto_close_time * 1000);
            }

            append_open_windows({
                window: newWindow,
                position: position,
                alert_type: alert_type,
                has_close_button: crossButton,
                base_html: html,
                contents: [
                    {
                        alert_id: alert_id,
                        html: html,
                        has_close_button: crossButton
                    }
                ]
            });

        } catch (error) {
            console.error("CreateTickerAlert error:", error);
        }
    }

    async removeTickerById(position, alert_id, get_open_windows, remove_from_open_windows) {
        const all_windows = get_open_windows();

        const ticker = all_windows.find(
            w => w.alert_type === "TickerAlert" && w.position === position
        );

        if (!ticker) return;

        ticker.contents = ticker.contents.filter(
            item => item.alert_id !== alert_id
        );

        if (ticker.contents.length === 0) {
            try {
                if (position === "bottom") {
                    await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);
                } else if (position === "top") {
                    await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterTop.exe"`);
                }
            } catch (err) {
                console.error(err);
            }

            if (!ticker.window.isDestroyed()) {
                ticker.window.close();
            }

            remove_from_open_windows(ticker.window);
            return;
        }

        const textArray = ticker.contents.map(item => {
            const pMatch = item.html.match(/<p[^>]*>(.*?)<\/p>/i);
            if (pMatch) return pMatch[1];
            // Fallback: extract text from div or other tags
            const textMatch = item.html.match(/>([^<]+)</);
            if (textMatch) return textMatch[1].trim();
            // Last resort: use entire HTML content
            return item.html.replace(/<[^>]*>/g, '').trim();
        });

        const mergedText = textArray.join(" &nbsp;&nbsp; • &nbsp;&nbsp; ");
        const closeTargetId = ticker.contents[0].alert_id;
        const updatedHTML = this.buildTickerWindowHtml(ticker.base_html, mergedText, closeTargetId);

        ticker.window.loadURL(
            `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`
        );
    }

    async closeTickerAlert(alertId) {
        const all_windows = this.get_open_windows();
        
        for (const ticker of all_windows) {
            if (ticker.alert_type === "TickerAlert" && ticker.contents) {
                const content = ticker.contents.find(c => c.alert_id === alertId);
                if (content) {
                    await this.removeTickerById(
                        ticker.position,
                        alertId,
                        this.get_open_windows.bind(this),
                        this.remove_from_open_windows.bind(this)
                    );
                    break;
                }
            }
        }
    }

    // Function to stop all ticker alerts
    stopAllTickerAlerts() {
        try {
            const all_windows = this.get_open_windows();
            const ticker_windows = all_windows.filter(w => w.alert_type === "TickerAlert");
            
            for (const ticker of ticker_windows) {
                if (ticker.window && !ticker.window.isDestroyed()) {
                    ticker.window.close();
                }
            }
            
            console.log('All ticker alerts stopped');
        } catch (error) {
            console.error('Error stopping ticker alerts:', error);
        }
    }

    // Function to acknowledge ticker alert when it appears
    acknowledgeTickerAlert(alertId, username) {
        try {
            const axios = require('axios');
            const config = require('./config.json');
            
            // Send acknowledgment to backend
            axios.post(`${config.apiBaseUrl}/ticker_alert_displayed/`, {
                alert_id: alertId,
                username: username
            })
            .then(response => {
                console.log(`Acknowledged ticker alert ${alertId} for ${username}:`, response.data);
            })
            .catch(error => {
                console.error(`Error acknowledging ticker alert ${alertId}:`, error);
            });
        } catch (error) {
            console.error('Error acknowledging ticker alert:', error);
        }
    }

    // Function to stop specific ticker alert
    stopTickerAlert(alertId) {
        try {
            const all_windows = this.get_open_windows();
            const ticker_windows = all_windows.filter(w => w.alert_type === "TickerAlert");
            
            for (const ticker of ticker_windows) {
                if (ticker.contents && ticker.contents.length > 0) {
                    const content = ticker.contents.find(c => c.alert_id === alertId);
                    if (content) {
                        // Remove this specific alert from ticker
                        ticker.contents = ticker.contents.filter(c => c.alert_id !== alertId);
                        
                        // Update ticker window content
                        if (ticker.contents.length === 0) {
                            // Close window if no more content
                            if (!ticker.window.isDestroyed()) {
                                ticker.window.close();
                            this.remove_from_open_windows(ticker.window);
                            console.log(`Ticker alert ${alertId} stopped and window closed`);
                            return;
                            }
                        } else {
                            // Update window with remaining content
                            const textArray = ticker.contents.map(item => {
                                const pMatch = item.html.match(/<p[^>]*>(.*?)<\/p>/i);
                                if (pMatch) return pMatch[1];
                                // Fallback: extract text from div or other tags
                                const textMatch = item.html.match(/>([^<]+)</);
                                if (textMatch) return textMatch[1].trim();
                                // Last resort: use entire HTML content
                                return item.html.replace(/<[^>]*>/g, '').trim();
                            });
                            
                            const mergedText = textArray.join(" &nbsp;&nbsp; • &nbsp;&nbsp; ");
                            const closeTargetId = ticker.contents[0]?.alert_id || alertId;
                            const updatedHTML = this.buildTickerWindowHtml(ticker.contents[0]?.html || "", mergedText, closeTargetId);
                            
                            if (!ticker.window.isDestroyed()) {
                                ticker.window.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`);
                                console.log(`Ticker alert ${alertId} stopped`);
                            }
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Error stopping ticker alert:', error);
        }
    }

    setConfig(config) {
        this.config = config;
    }
}

module.exports = AlertManager;
