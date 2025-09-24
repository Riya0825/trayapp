const { app,BrowserWindow, Tray, Menu, screen } = require('electron');
const url = require('url');
const path = require('path');
const fs = require("fs");

const localStoragePath =  path.join(__dirname, 'localstorage.json');

// Function to get token from local.json
function getTokenFromLocalJson() {
  try {
    const data = fs.readFileSync(localStoragePath, 'utf-8');
    const json = JSON.parse(data);
    return {
      token: json.token || null,
      logintoken:json.logintoken || null
    };
    
   
    
  } catch (error) {
    console.error('Error reading local.json:', error);
    return null;
  }
}

class MainScreen {
  window;
  tray;

  position = {
    width: 800,
    height: 600,
    maximized: false,
  };

  constructor() {
    this.createWindow();
    this.createTray();
    this.handleEvents();
  }

  createWindow() {

  // width will be in vw and height will be in vh, so we need to convert them to pixels
  var screen_height=screen.getPrimaryDisplay().workAreaSize.height;
  var screen_width=screen.getPrimaryDisplay().workAreaSize.width;

  this.position.width= (45 * screen_width) / 100;
  this.position.height= (55 * screen_height) / 100;
  //convert width and height to integer

  this.position.width=parseInt(this.position.width);
  this.position.height=parseInt(this.position.height);
    this.window = new BrowserWindow({
      width: this.position.width,
      height: this.position.height,
      show: true,
      transparent: false,
      frame: false,
      resizable:false,
      icon:path.join(__dirname,"../assets/img/download.png"),
      webPreferences: {
        nodeIntegration: true,
        contextIsolation: true,
        preload: path.join(__dirname, './frontend/preload.js'),
      }
    });

    // this.window.loadFile('./src/frontend/page.html');
    this.window.loadURL(url.format({
      pathname: path.join(__dirname, 'frontend/old_page.html'),
      
      // pathname: path.join(__dirname, 'frontend/index.html'),
      protocol: 'file:',
      slashes: true
    }));

    // BOTTOM-RIGHT Positioning
    const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
    this.window.setPosition(screenWidth - this.position.width, screenHeight - this.position.height);

    this.window.on('close', (event) => {
      event.preventDefault();
      this.window.hide();
    });
  }

  createTray() {
    this.tray = new Tray(path.join(__dirname, '../assets/img/download.png'));
    this.tray.setToolTip('QComm');
    this.tray.on('click', () => {
      if (this.window.isVisible()) {
        this.window.hide();
      }
      else {
        this.window.show();
        // reposition the window to bottom-right
        const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
        this.window.setPosition(screenWidth - this.position.width, screenHeight - this.position.height);
        
      }
      
    });
  }

  handleEvents() {
    app.whenReady().then(async () => {
      await this.window.loadFile('./src/frontend/old_page.html');
      // const tokens = getTokenFromLocalJson();
      // // Check if token exists, else check if logintoken exists
      // const chosenToken = tokens.token || tokens.logintoken;

      // console.log("Chosen Token: ", chosenToken);

      // if (chosenToken) {
      //     if (tokens.logintoken) {
      //         console.log("Login token exists, loading old_page.html");
      //         await this.window.loadFile('./src/frontend/old_page.html');
      //     } else {
      //         console.log("Main token exists, loading manual_client_dashboard.html");
      //         await this.window.loadFile('./src/frontend/manual_client_dashboard.html');
      //     }
      // } else {
      //     console.log("No token found, loading index.html");
      //     await this.window.loadFile('./src/frontend/index.html');
      // }
        // this.window.show();

    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') {
        app.quit();
      }
    });

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        this.createWindow();
      }
    });
  }
}

module.exports = MainScreen;
