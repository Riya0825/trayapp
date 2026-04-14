const {app, BrowserWindow, screen, ipcMain, contextBridge,} = require('electron');
const path = require('path');
const url = require('url');
const {show_alerts,retrive_alert,manual_client_dashboard,local_storage,close_ticker_alert} = require('./src/show_alerts_process');
// const {changeWallpaperLockscreen,deleteLockscreenRegistry} = require('./src/set_wallpaper_lockscreen')
// const {manual_client_dashboard} = require('./src/frontend/manual_script')
const MainScreen = require("./src/MainScreen");
const fs = require("fs");
var AutoLaunch = require('auto-launch');
const { exec,execFile } = require('child_process');
const axios = require('axios');
const config = require('./config.json')
const util = require('util');
const execPromise = util.promisify(exec);
const os = require('os');
const https = require('https');  // Ensure https is required
const WebSocket = require('ws');
const { buildTickerWindowHtml } = require('./src/show_alerts_process');
const AlertManager = require('./alertManager.js');

const agent = new https.Agent({
    rejectUnauthorized: false,
    });



// getLogonHostname()
let systemusername;
// Function to get the logon username
function getLogonUsername() {
    // Use config logon_name instead of system username
    systemusername = config.logon_name || 'alex'; // Default to 'alex' if not set
    console.log('Using configured username:', systemusername)
    return systemusername;  // Returns the configured logon username
  }

getLogonUsername()

// const logger = require('./logger');
// logger.log("some text")
// This line gets the code from the newly created file logger.js
const logger = require('./logger');
logger.log('App Start!');
var open_windows = []; // a global array to keep track of open windows
let mainWindow;
let alertManager; // AlertManager instance
// var token = localStorage.getItem('token');


// Define the path to the localstorage.json file
const localStoragePath = path.join(__dirname, 'src', 'localstorage.json');

// Function to save token to localstorage.json
function saveTokenToLocalStorage(token, username) {


    console.log("Saving Token:", token);
    console.log("Saving Username:", username);
    const data = {
        token: token,
        username: username
    };

    // Write the token and username to the localstorage.json file
    fs.writeFile(localStoragePath, JSON.stringify(data, null, 2), 'utf-8', (err) => {
        if (err) {
            console.error('Error writing to localstorage.json:', err);
        } else {
            console.log('Token and username saved to localstorage.json');
        }
    });
}
//document.getElementById("logoutButton").addEventListener("click", logoutUser);

//const localStoragePath = path.join(__dirname, 'src', 'localstorage.json');

function logoutUser() {
  // Clear the localstorage.json file
  fs.writeFile(localStoragePath, JSON.stringify({}, null, 2), 'utf-8', (err) => {
      if (err) {
          console.error('Error clearing localstorage.json:', err);
      } else {
          console.log('localstorage.json has been cleared.');
      }
  });

  // Optionally, clear session storage in the browser
  // sessionStorage.clear();

  // Redirect to login page
  //window.location.href = "index.html";
}

// Function to get token and username from local.json
function getTokenAndUsernameFromLocalJson() {
    try {
      // Read the file content from the provided path
      const data = fs.readFileSync(localStoragePath, 'utf-8');
      const json = JSON.parse(data);
      
      // Extract token and username
      const token = json.token || null;
      const username = json.username || null;
      const logintoken = json.logintoken || null;
      
      // Print token and username to the console
      console.log('Token:', token);
      console.log('Username:', username);
      console.log('Login Token:', logintoken);
      // Return both token and username
      return {
        token: token,
        username: username,
        logintoken: logintoken
      };
    } catch (error) {
      console.error('Error reading local.json:', error);
      return {
        token: null,
        username: null,
        logintoken: null
      };
    }
}


function createFolderInPublic() {
    const publicFolderPath = 'C:/Users/Public/QcommClient';
    // const wallpaperFolderPath = path.join(publicFolderPath, 'wallpaper');
    // const lockscreenFolderPath = path.join(publicFolderPath, 'lockscreen');

    fs.mkdir(publicFolderPath, { recursive: true }, (err) => {
        if (err) {
            console.error('Error creating folder:', err);
            return;
        }
        console.log('Folder created successfully:', publicFolderPath);

        // fs.mkdir(wallpaperFolderPath, { recursive: true }, (err) => {
        //     if (err) {
        //         console.error('Error creating wallpaper folder:', err);
        //         return;
        //     }
        //     console.log('Wallpaper folder created successfully:', wallpaperFolderPath);
        // });

        // fs.mkdir(lockscreenFolderPath, { recursive: true }, (err) => {
        //     if (err) {
        //         console.error('Error creating lockscreen folder:', err);
        //         return;
        //     }
        //     console.log('Lockscreen folder created successfully:', lockscreenFolderPath);
        // });
    });
}
createFolderInPublic()

function runBatchFile() {
    console.log("Batch file");

    // Get the absolute path to the batch file
    const batchFileName = 'autolaunch.bat';
    // const batchFilePath = path.join(__dirname, batchFileName);
    // const batchFilePath = `"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\batchFile\\autolaunch.bat"`
    const batchFilePath = path.join("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\batchFile", batchFileName);

    // Check if the batch file exists
    if (fs.existsSync(batchFilePath)) {
        console.log(`Batch file found: ${batchFilePath}`);
        
        // Execute the batch file
        execFile(batchFilePath, (error, stdout, stderr) => {
            if (error) {
                console.error(`Error executing batch file: ${error}`);
                return;
            }
            console.log(`Batch file output: ${stdout}`);
        });
    } else {
        console.error(`Batch file not found: ${batchFilePath}`);
    }
}

runBatchFile()

// DISABLED: Using WebSocket instead of polling
// async function time_check() {
//     try {
//         const agent = new https.Agent({
//             rejectUnauthorized: false,  // Ignore SSL certificate verification
//           });
//       // Fetch the time from the server with the custom https agent
//       const response = await axios.get(`${config.server_url}client_polling/`, {
//         // httpsAgent: agent,  // Pass the custom https agent here
//       });
  
//       const time = response.data.time;
//       const exact_time = time * 1000; // Convert the time to milliseconds
  
//       // Log the exact time if a
//       console.log("Fetched time:", exact_time);
  
//       // Execute the background process after fetching the time
//       executeBackgroundProcess(exact_time);
  
//     } catch (error) {
//         console.error("Error in time_check:", error.message);
//         // In case of error, execute the background process with a default time
//         executeBackgroundProcess(20000); // Default time 20 seconds
//     }
// }

// DISABLED: Using WebSocket instead of polling
// function executeBackgroundProcess(exact_time) {
//     logger.log("Calling API in Background");

//     // Set interval based on the time received from the server or default time
//     setInterval(() => {
//         show_alerts(append_open_windows, get_open_windows, remove_from_open_windows);
//         // changeWallpaperLockscreen();
//         logger.log("Calling API in Background");
//     }, 5000);
// }

// DISABLED: Using WebSocket instead of polling
// time_check()
// let mainScreen;

let socket;

function setupWebSocket() {
  const wsUrl = config.websocket_url + config.logon_name + '/' + config.machine_name + '/electron/';
  
  function connect() {
    console.log('🔌 Connecting to WebSocket:', wsUrl);
    logger.log('🔌 Connecting to WebSocket:', wsUrl);
    logger.log('📡 Using WebSocket instead of API polling - No more background API calls!');
    socket = new WebSocket(wsUrl);

    socket.onopen = function() {
      console.log('✅ Connected to alert server via WebSocket');
      logger.log('✅ Connected to alert server via WebSocket');
    };

    socket.onmessage = function(event) {
      try {
        const alert = JSON.parse(event.data);
        console.log('Real-time Alert Received via WebSocket:', alert.alert_name || 'Alert');
        console.log('Full alert data:', JSON.stringify(alert, null, 2));
        logger.log('Real-time Alert Received via WebSocket:', alert.alert_name || 'Alert');
        logger.log('Full alert data:', JSON.stringify(alert, null, 2));
        
        // Use AlertManager to handle the alert
        console.log('Calling alertManager.showAlertOnScreen...');
        alertManager.showAlertOnScreen(alert);
        console.log('alertManager.showAlertOnScreen called');

      } catch (error) {
        console.error('Error parsing alert data:', error);
        logger.log('Error parsing alert data:', error);
      }
    };

    socket.onerror = function(error) {
      console.error('❌ WebSocket error:', error);
      logger.log('❌ WebSocket error:', error);
      // Reconnect after 5 seconds
      setTimeout(connect, 5000);
    };

    socket.onclose = function() {
      console.log('🔌 WebSocket connection closed - Reconnecting...');
      logger.log('🔌 WebSocket connection closed - Reconnecting...');
      setTimeout(connect, 5000);
    };
  }
  
  connect();
}


// Define the application name
const appName = 'Qcomm';

// Define a function to find the installation path of the application
function findInstallationPath() {
    // Try to find the installation path using environmental variables or system paths
    const possiblePaths = [
        process.env.PROGRAMFILES && path.join(process.env.PROGRAMFILES, appName, `${appName}.exe`),
        process.env['ProgramFiles(x86)'] && path.join(process.env['ProgramFiles(x86)'], appName, `${appName}.exe`)
    ];

    // Find the first existing path
    const installationPath = possiblePaths.find(filePath => filePath && require('fs').existsSync(filePath));

    return installationPath;
}

// Enable auto-launch for the application
const installPath = findInstallationPath();
if (installPath) {
    const qcommAutoLauncher = new AutoLaunch({
        name: appName,
        path: installPath,
    });
    qcommAutoLauncher.enable();
    console.log(`Auto-launch enabled for ${appName} at: ${installPath}`);
} else {
    console.error(`Installation path for ${appName} not found.`);
}


//close alert listner
ipcMain.on('closeAlert', async (event, arg) => {

    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window || window.isDestroyed()) {
        console.error('closeAlert: sender window not found or already destroyed');
        return;
    }

    var open_windows_item=filter_open_windows(window);
    const open_window_full_item = get_open_window_item(window);
    if (!open_windows_item) {
        console.error('closeAlert: window metadata not found in open_windows');
        if (!window.isDestroyed()) {
            window.close();
        }
        return;
    }
    console.log("Open Windows item", open_windows_item)
    var alert_ID=open_windows_item.alert_id;

    

    var alert_type=open_windows_item.alert_type;
    console.log("Alert Type:",alert_type)
    var close_eventname=`Closed ${alert_type}`;
    var position=open_windows_item.position;
    console.log("Position:",position)

    if (alert_type === 'TickerAlert') {
        const parsedAlertId = parseInt(arg, 10);
        const fallbackAlertId = open_window_full_item && open_window_full_item.contents && open_window_full_item.contents[0]
            ? parseInt(open_window_full_item.contents[0].alert_id, 10)
            : NaN;
        const resolvedAlertId = Number.isFinite(parsedAlertId) ? parsedAlertId : fallbackAlertId;

        if (!Number.isFinite(resolvedAlertId)) {
            console.error('closeAlert: ticker alert id not found, skipping close to avoid closing all ticker alerts');
            return;
        }

        await close_ticker_alert(
            position,
            resolvedAlertId,
            get_open_windows,
            remove_from_open_windows
        );
        return;
    }
    
    try {
        // Get the absolute path to the .exe files
        const unregisterBottomExePath = `"${path.join(__dirname, 'unregisterBottom.exe')}"`;
        const unregisterTopExePath = `"${path.join(__dirname, 'unregisterTop.exe')}"`;

        if(position==='bottom') {
            // wait for exec to complete
            // const {stdout, stderr} = await execPromise(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\unregisterBottom.exe"`);
            
            const {stdout, stderr} = await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);
        }
        else if(position==='top') {       
            // const {stdout: stdout1, stderr: stderr1} = await execPromise(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\unregisterTop.exe"`);
            
            const {stdout: stdout1, stderrok: stderr1} = await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterTop.exe"`);
        }
    } catch (error) {
        console.log(error);
    }
    remove_from_open_windows(window);
    const agent = new https.Agent({
             rejectUnauthorized: false,
             });
    const response = await axios.post(`${config.server_url}client_event/`,
        
        { 
            alert_id: parseInt(alert_ID),
            logon_name: config.logon_name,
            event_name: close_eventname,
        },
        // { httpsAgent: agent }  
    );
    const responseData = response.data;
    console.log("Client Event Response:", responseData);
    if (!window.isDestroyed()) {
        window.close();
    }
});


//get_config listner pass contents of config.json to renderer
//rednere will call sendsync to get the config
ipcMain.on("getConfig", (event) => {
    const configPath = path.join(__dirname, 'config.json');
    try {
      const config = fs.readFileSync(configPath, "utf8");
      event.returnValue = JSON.parse(config);
    } 
    catch (error) {
        logger.log(error)
        console.error("Error reading config file:", error);
        event.returnValue = {}; // Return empty object or handle error as needed
    }
  });




ipcMain.on('local_token_username', ( event, token, username) => {
        saveTokenToLocalStorage(token,username);
});
ipcMain.on('getTokenAndUsernameFromLocalJson', (event) => {
    const { token, username,logintoken } = getTokenAndUsernameFromLocalJson(); // Get token and username
     event.returnValue = { token, username,logintoken };
})

// opening alert from history listner
ipcMain.on('bridge_retrive_alert', (event, alert_id) => {
    retrive_alert(alert_id,append_open_windows,get_open_windows,remove_from_open_windows);
});
ipcMain.on('system_username', (event) => {
    event.returnValue = config.logon_name; 
})

ipcMain.on('system_hostname', (event) => {
    systemhostname= os.hostname();
    console.log(systemhostname)
    event.returnValue = systemhostname; 
    event.returnValue = systemhostname; 
})

// deleting registry's entry(lockscreen)
ipcMain.on('registry-reset', () => {
    deleteLockscreenRegistry()
});
ipcMain.on('logout', () => {
    logoutUser()
});

ipcMain.on('hide-main-window', () => {
    if (mainWindow && mainWindow.window && !mainWindow.window.isDestroyed()) {
        mainWindow.window.hide();
    }
});

// ipcMain.on('ticker-close', async (event, alert_id) => {
//     const window = BrowserWindow.fromWebContents(event.sender);
//     if (!window || window.isDestroyed()) {
//         return;
//     }

//     const open_windows_item = filter_open_windows(window);
//     const open_window_full_item = get_open_window_item(window);
//     if (!open_windows_item || open_windows_item.alert_type !== 'TickerAlert') {
//         return;
//     }

//     const parsedAlertId = parseInt(alert_id, 10);
//     const fallbackAlertId = open_window_full_item && open_window_full_item.contents && open_window_full_item.contents[0]
//         ? parseInt(open_window_full_item.contents[0].alert_id, 10)
//         : NaN;
//     const resolvedAlertId = Number.isFinite(parsedAlertId) ? parsedAlertId : fallbackAlertId;

//     if (!Number.isFinite(resolvedAlertId)) {
//         return;
//     }

//     const alertItem = open_window_full_item.contents.find(
//         item => parseInt(item.alert_id, 10) === resolvedAlertId
//     );

//     if (!alertItem) {
//         return;
//     }

//     // Only close if close button allowed
//     if (alertItem.has_close_button === true) {

//         await close_ticker_alert(
//             open_windows_item.position,
//             resolvedAlertId,
//             get_open_windows,
//             remove_from_open_windows
//         );

//     }

//     // await close_ticker_alert(
//     //     open_windows_item.position,
//     //     resolvedAlertId,
//     //     get_open_windows,
//     //     remove_from_open_windows
//     // );
// });

ipcMain.on('ticker-close', async (event) => {

    const window = BrowserWindow.fromWebContents(event.sender);

    if (!window || window.isDestroyed()) return;

    const ticker = get_open_window_item(window);

    if (!ticker || !ticker.contents) return;

    ticker.contents = ticker.contents.filter(
        item => item.has_close_button === false
    );

    if (ticker.contents.length === 0) {

        window.close();
        remove_from_open_windows(window);
        return;

    }

    const textArray = ticker.contents.map(item => {

        const match = item.html.match(/<p>(.*?)<\/p>/);
        return match ? match[1] : "";

    });

    const mergedText = textArray.join(" &nbsp;&nbsp; • &nbsp;&nbsp; ");

    const updatedHTML = buildTickerWindowHtml(
        ticker.base_html,
        mergedText,
        ticker.contents[0].alert_id
    );

    ticker.window.loadURL(
        `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`
    );

});  

postponedAlerts=[]
console.log("Postponed Alerts:", postponedAlerts)
// postpone functionality
ipcMain.on('postponeAlert', async (event, time,alert_id) => {
    console.log("postponeAlertTime",time)
    console.log("postponeAlertId",alert_id)
    var postponed_eventname='Postponed Alert'
    const agent = new https.Agent({
             rejectUnauthorized: false,
             });

    const response = await axios.post(`${config.server_url}client_event/`,
        {
            alert_id: parseInt(alert_id),
            logon_name: systemusername,
            event_name: postponed_eventname,
        },
        // { httpsAgent: agent }  
    );
    const responseData = response.data;
    console.log("Client Event Response:", responseData);
    
    const delayInMilliseconds = time * 1000; // Convert minutes to milliseconds
    
    postponedAlerts.push({ id: alert_id, time: delayInMilliseconds});
    setTimeout(() => {
        const alert = postponedAlerts.shift(); // Retrieve and remove the first alert from the array
        console.log("Alert",alert)
        if (alert) {
            retrive_alert(alert.id, append_open_windows, get_open_windows, remove_from_open_windows);
        }
    }, delayInMilliseconds);
    const window = BrowserWindow.fromWebContents(event.sender);
    if (!window || window.isDestroyed()) {
        console.error('postponeAlert: sender window not found or already destroyed');
        return;
    }

    remove_from_open_windows(window);
    window.close();
});


//getter setter for open windows
function get_open_windows(){
    return open_windows;
}

function append_open_windows(window){
    open_windows.push(window);                

}

function remove_from_open_windows(window){
    open_windows = open_windows.filter((item) => item.window !== window);
    console.log("Open Windows Count: ", open_windows.length);
}

function get_open_window_item(window){
    return open_windows.find((item) => item.window === window) || null;
}

function filter_open_windows(window){
    var foundWindow=open_windows.find((item) => item.window === window);
    //return single window
    // return temp_list[0];

    // If window is found, return its alert_type and position, otherwise return null
    if (foundWindow) {
        // const position = open_windows.indexOf(foundWindow);
        return {
            alert_type: foundWindow.alert_type,
            position: foundWindow.position,
            alert_id: foundWindow.alertId
        };
    } else {
        return null;
        }
} 



// function filter_open_windows(window) {
//     // Find the window in the open_windows array
//     const foundWindow = open_windows.filter((item) => item.window !== window);
//     // If window is found, return its alert_type, otherwise return null
//     return foundWindow ? foundWindow.alert_type : null;
// }

// create main window
function createWindow() {
    mainWindow = new MainScreen(); // Use MainScreen class to create the window
  }



// handling single app instance
const gotTheLock = app.requestSingleInstanceLock()

if (!gotTheLock)   {
    app.quit()
}
else{
    app.on('second-instance', (event, commandLine, workingDirectory) => {
        // Someone tried to run a second instance, we should focus our window.
        if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore()
            mainWindow.focus()
        }
    })

    app.whenReady().then(() => {
        // createFolderInPublic()
        createWindow();
        
        // Initialize AlertManager
        alertManager = new AlertManager();
        alertManager.setConfig(config);
        
        // Start WebSocket if autoStart is enabled
        if (config.autoStart) {
            setupWebSocket();
        }
    })

}

// global exception handling
process.on("uncaughtException", function (err) {
    console.log(err);
    logger.log(err)
  });
  









