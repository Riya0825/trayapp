const { app, BrowserWindow, screen, ipcMain, } = require('electron');
const config = require('../config.json');
const axios = require('axios');
const path = require('path');
const { get } = require('http');
const sound = require("sound-play");
const logger = require('../logger')
const { exec } = require('child_process');
const util = require('util');
const execPromise = util.promisify(exec);
const fs = require("fs");
const jwt = require('jsonwebtoken');
// const cssContent = require('../bootstrap.min.css');
// const {unRegisterAlerts} = require('../main')

module.exports = {
    show_alerts,
    retrive_alert,
    manual_client_dashboard,
    local_storage,
    get_local_storage_token
}

var currenttoken=' ';
function manual_client_dashboard(token) {
    currenttoken=token
}

function local_storage(token) {
    currenttoken=token;
    
}
  
function get_local_storage_token() {
    return currenttoken
}
console.log("local storage",currenttoken)
console.log("Current Token show_alerts_process.js...............",currenttoken)
async function retrive_alert(alert_id,append_open_windows,get_open_windows,remove_from_open_windows)
{
    try {
        const axiosconfig ={
            headers:{
                "Content-Type": "application/json",
                "Authorization": `Bearer ${currenttoken}`
            }
        }
        if (currenttoken!==' ') {
            const response = await axios.get(
                `${config.server_url}manual_client/client_history/${alert_id}/`, axiosconfig
            );
            var responseData = response.data;
        } else {
            const response = await axios.get(
                `${config.apiBaseUrl}/client_history/${alert_id}/?logonName=${config.logon_name}`
            );
            var responseData = response.data;
        }
        
        const fullResponse = responseData.data;
        const alert_type = fullResponse.alert_details.alert_type;
        if (alert_type=="TickerAlert"){
            CreateTickerAlert(fullResponse,append_open_windows,get_open_windows,remove_from_open_windows);
        }
        else{
            createPopupWindow(fullResponse,append_open_windows,get_open_windows,remove_from_open_windows);
        }
    } catch(error) {
        logger.log('Error in retrieve alert function: ', error)
        console.error('Error in retrieve alert function: ', error)
    }
}

function createPopupWindow(fullResponse,append_open_windows,get_open_windows,remove_from_open_windows) 
{
    try { 
        // //initializing variables
        // const html = fullResponse.alert_details.html;
        // const auto_close = fullResponse.alert_details.auto_close;
        // const auto_close_time = fullResponse.alert_details.auto_close_time;
        // const allow_manual_close = fullResponse.alert_details.allow_manual_close;
        // const alert_type = fullResponse.alert_details.alert_type;
        // const position = fullResponse.alert_details.position;
        // const screen_mode = fullResponse.alert_details.fullscreen;
        // const height = fullResponse.alert_details.height;
        // const width = fullResponse.alert_details.width;
        // const alertId = fullResponse.alert_id;
        // const high_priority = fullResponse.alert_details.high_priority;
        
        //initializing variables  FOR 4k SCREEN WITH PERCENTAGE CODE
        const html = fullResponse.alert_details.html;
        console.log("HTML:",html);
        const auto_close = fullResponse.alert_details.auto_close;
        const auto_close_time = fullResponse.alert_details.auto_close_time;
        const allow_manual_close = fullResponse.alert_details.allow_manual_close;
        const alert_type = fullResponse.alert_details.alert_type;
        const position = fullResponse.alert_details.position;
        const screen_mode = fullResponse.alert_details.fullscreen;
        var height = fullResponse.alert_details.height;
        console.log("Popup Alert Height::: ",height);

        var width = fullResponse.alert_details.width;
        console.log("Popup Alert Width:::  ",width);

        const alertId = fullResponse.alert_id;
        const high_priority = fullResponse.alert_details.high_priority;
        
        
        // width will be in vw and height will be in vh, so we need to convert them to pixels
        var screen_height=screen.getPrimaryDisplay().workAreaSize.height;
        var screen_width=screen.getPrimaryDisplay().workAreaSize.width;

        width= (width * screen_width) / 100;
        height= (height * screen_height) / 100;
        //convert width and height to integer

        width=parseInt(width);
        height=parseInt(height);

        
        const newWindow = new BrowserWindow({
            width: parseInt(width) || 800,
            height: parseInt(height) || 600,
            // alwaysOnTop: high_priority,
            frame:false,
            show: false,
            resizable:true,
            skipTaskbar:true,
            icon:path.join(__dirname,"../assets/img/download.png"),
            webPreferences: {
                nodeIntegration: true,
                contextIsolation: false,
                backgroundThrottling: false,
                devTools: true
            }
        });

        if (alert_type!=='SurveyAlert') {

            // Read the CSS file content
            const cssPath = path.join(__dirname, '/bootstrap.min.css'); // Adjust the path as necessary
            const cssContent = fs.readFileSync(cssPath, 'utf-8');

            // Embed CSS into the HTML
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
            // adding html content to the window
            newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(htmlContent)}`);
        }

        else {
            newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);
        }
        newWindow.on('ready-to-show', () => {

            sound.play("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\sounds\\2.mp3");

            newWindow.show();
            
        });

        if (high_priority) {
            newWindow.setAlwaysOnTop(true,'normal');
        }


        // if auto close is enabled, close the window after the specified time
        if (auto_close) {
            setTimeout(() => {
                if (newWindow.isDestroyed()){
                    return;
                }
                else{
                    remove_from_open_windows(newWindow);
                    newWindow.close();
                }
            },  1250* 1000);
        }

        // setting the position of the window
        const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;
        if (screen_mode==="window"){
            switch (position) 
            {
                case "top-left":
                    // newWindow.setPosition(0, 0);
                    var all_windows=get_open_windows();
                    //filter objects with top-left position
                    const top_left_windows=all_windows.filter(window=>window.position=="top-left");
                    //if no windows with top-left position, set position to 0,0
                    if (top_left_windows.length==0){
                        newWindow.setPosition(0, 0);
                    }
                    //if windows with top-left position, set position to 20 pixels right and 20 pixels down
                    else{
                        var last_top_left_window=top_left_windows[top_left_windows.length-1];
                        const lastBounds=last_top_left_window.window.getBounds();
                        xOffsetTL = lastBounds.x +20;
                        yOffsetTL = lastBounds.y +20;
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
                    // newWindow.setPosition(screenWidth - width, 0);
                    var all_windows=get_open_windows();
                    //filter objects with top-right position
                    const top_right_windows=all_windows.filter(window=>window.position=="top-right");
                    //if no windows with top-right position, set position to screenWidth-width,0
                    if (top_right_windows.length==0){
                        newWindow.setPosition(screenWidth - width, 0);
                    }
                    //if windows with top-right position, set position to 20 pixels left and 20 pixels down
                    else{
                        var last_top_right_window=top_right_windows[top_right_windows.length-1];
                        const lastBounds=last_top_right_window.window.getBounds();
                        xOffsetTR = lastBounds.x -20;
                        yOffsetTR = lastBounds.y +20;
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
                    // newWindow.setPosition(0, screenHeight - height);
                    var all_windows=get_open_windows();
                    //filter objects with bottom-left position
                    const bottom_left_windows=all_windows.filter(window=>window.position=="bottom-left");
                    //if no windows with bottom-left position, set position to 0,screenHeight-height
                    if (bottom_left_windows.length==0){
                        newWindow.setPosition(0, screenHeight - height);
                    }
                    //if windows with bottom-left position, set position to 20 pixels right and 20 pixels up
                    else{
                        var last_bottom_left_window=bottom_left_windows[bottom_left_windows.length-1];
                        const lastBounds=last_bottom_left_window.window.getBounds();
                        xOffsetBL = lastBounds.x +20;
                        yOffsetBL = lastBounds.y -20;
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
                    // newWindow.setPosition(screenWidth - width, screenHeight - height);
                    var all_windows=get_open_windows();
                    //filter objects with bottom-right position
                    const bottom_right_windows=all_windows.filter(window=>window.position=="bottom-right");
                    //if no windows with bottom-right position, set position to screenWidth-width,screenHeight-height
                    if (bottom_right_windows.length==0){
                        newWindow.setPosition(screenWidth - width, screenHeight - height);
                    }
                    //if windows with bottom-right position, set position to 20 pixels left and 20 pixels up
                    else{
                        var last_bottom_right_window=bottom_right_windows[bottom_right_windows.length-1];
                        const lastBounds=last_bottom_right_window.window.getBounds();
                        xOffsetBR = lastBounds.x -20;
                        yOffsetBR = lastBounds.y -20;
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
                    // newWindow.center();
                    var all_windows=get_open_windows();
                    //filter objects with center position
                    const center_windows=all_windows.filter(window=>window.position=="center");
                    //if no windows with center position, set position to center
                    if (center_windows.length==0){
                        newWindow.center();
                    }
                    //if windows with center position, set position to 20 pixels right and 20 pixels down
                    else{
                        var last_center_window=center_windows[center_windows.length-1];
                        const lastBounds=last_center_window.window.getBounds();
                        xOffsetC = lastBounds.x +20;
                        yOffsetC = lastBounds.y +20;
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
        }
        else{
            newWindow.setFullScreen(true);
        }
        

        //adding window object to open windows list
        append_open_windows({
            window: newWindow,
            alertId: alertId,
            screen_mode: screen_mode,
            position: position,
            alert_type: alert_type,
        })
    } catch(error) {
        logger.log('Error in createPopupWindow function: ',error)
        console.error('Error in createPopupWindow function: ',error)
    }

}

function CreateTickerAlert(fullResponse,append_open_windows,get_open_windows,remove_from_open_windows)
{
    try {
        console.log("Creating Ticker Alert");

        const alert_id=fullResponse.alert_id;
        const alert_details=fullResponse.alert_details;

        const high_priority=true;
        var html=alert_details.html;
        const auto_close=alert_details.auto_close;
        const cross_button=alert_details.cross_button;
        const scroll_direction=alert_details.scroll_direction;
        const allow_manual_close=alert_details.allow_manual_close;
        const alert_title=alert_details.alert_title;
        const body_text=alert_details.body_text;
        const auto_close_time=alert_details.auto_close_time;
        const alert_type=alert_details.alert_type;
        const position=alert_details.position;

        var full_content=`${alert_title} &nbsp ${body_text}`;


        const width=screen.getPrimaryDisplay().workAreaSize.width;

        //find 4 percent of screen height
        var height= (9 * screen.getPrimaryDisplay().workAreaSize.height) / 100;
        height=parseInt(height);
        const newWindow = new BrowserWindow({
            width: parseInt(width) ,
            height: parseInt(height),
            // alwaysOnTop: high_priority,
            frame:false,
            resizable:true,
            skipTaskbar:true,
            thickFrame:false,
            icon:path.join(__dirname,"../assets/img/download.png"),
            webPreferences: {
                nodeIntegration: true,
                contextIsolation: false,
                backgroundThrottling: false,
                devTools: true
            }
        });


        //finding previously opened ticker alerts
        const all_windows=get_open_windows();
        const ticker_windows=all_windows.filter(window=>window.alert_type=="TickerAlert");

        //finding same position ticker alerts
        const same_position_ticker_windows=ticker_windows.filter(window=>window.position==position);
        
        if (same_position_ticker_windows.length>0){
            console.log("More than 1 ticker alert found at same position");
            //append last ticker alert_title and body_text to the new alert

            const last_ticker_alert=same_position_ticker_windows[same_position_ticker_windows.length-1];
            console.log("Last Ticker Alert: ",last_ticker_alert);
            const last_full_content=last_ticker_alert.full_content;
            
            full_content=`${last_full_content} || ${full_content}`;
            
            // // find div with id header-scroll-text and replace its internal html with full_content
            // const js_code=`document.getElementById("header-scroll-text").innerHTML="${full_content}";`;
            // newWindow.webContents.executeJavaScript(js_code);

            var script_to_add=`<script>document.getElementById("header-scroll-text").innerHTML="${full_content}";</script>`;
            html=html+script_to_add;

            exec(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {
                if (err) {
                    console.error(`Error executing the external executable: ${err}`);
                    return;
                }
                console.log(`External executable output: ${stdout}`);
            });

            

            // exec(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {
            //     if (err) {
            //         console.error(`Error executing the external executable: ${err}`);
            //         return;
            //     }
            //     console.log(`External executable output: ${stdout}`);
            // });



            // close the last ticker alert
            remove_from_open_windows(last_ticker_alert.window);
            last_ticker_alert.window.close();
        }


        // adding html content to the window
        newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);
        
        newWindow.on('ready-to-show', () => {
            sound.play("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\sounds\\2.mp3");

            newWindow.show();
            // sound.play("D:\\Office Project\\Electron\\QcommTickerClientElectron\\sounds\\2.mp3");    
        });
        

        newWindow.setAlwaysOnTop(true,'normal');
        
        //postion the window
        const bottomPositionY = screen.getPrimaryDisplay().workAreaSize.height - height;
        const registerBottomExePath = `"${path.join(__dirname, 'registerBottom.exe')}"`;
        const registerTopExePath = `"${path.join(__dirname, 'registerTop.exe')}"`;
        if (position==="bottom") 
        {
            newWindow.setTitle("TickerAlertBottom")
            newWindow.setPosition(0, bottomPositionY); // for bottom of the screen
            // Run the external executable
            exec(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {
                if (err) {
                    console.error(`Error executing the external executable: ${err}`);
                    return;
                }
                console.log(`External executable output: ${stdout}`);
            });

            // exec(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {
            //     if (err) {
            //         console.error(`Error executing the external executable: ${err}`);
            //         return;
            //     }
            //     console.log(`External executable output: ${stdout}`);
            // });
        }
        else {
            newWindow.setTitle("TickerAlertTop")
            newWindow.setPosition(0, 0);
            // // Run the external executable
            exec(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {
                if (err) {
                    console.error(`Error executing the external executable: ${err}`);
                    return;
                }
                console.log(`External executable output: ${stdout}`);
            });

            // exec(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {
            //     if (err) {
            //         console.error(`Error executing the external executable: ${err}`);
            //         return;
            //     }
            //     console.log(`External executable output: ${stdout}`);
            // });
        }


        // if auto close is enabled, close the window after the specified time
        if (auto_close) {
            setTimeout(async () => {
                if (newWindow.isDestroyed()){
                    return;
                }
                else{  
                    if(position==='bottom') {
                        
                        // wait for exec to complete
                        // const {stdout, stderr} = await execPromise(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\unregisterBottom.exe"`);
                        
                        const {stdout, stderr} = await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);
                    }
                    else if(position==='top') {       
                        // const {stdout: stdout1, stderr: stderr1} = await execPromise(`"D:\\Office Project\\Electron\\QcommTickerClientElectron\\cCode\\unregisterTop.exe"`);
                        
                        const {stdout: stdout1, stderr: stderr1} = await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterTop.exe"`);
                    }
                    remove_from_open_windows(newWindow);
                    newWindow.close();
                }
            }, auto_close_time * 60 * 1000);
        }


        //adding window object to open windows list
        append_open_windows({
            window: newWindow,
            alertId: alert_id,
            position: position,
            alert_type: alert_type,
            full_content:full_content,
        })
    } catch(error) {
        logger.log('Error in CreateTickerAlert function: ',error)
        console.error('Error in CreateTickerAlert function: ',error)
    }
}

async function alert_displayed(alert_id)
{
    try {
        if (alert_id) {
            try {
                if (currenttoken!==' ') {
                    console.log("Alert Id",alert_id)
                    const axiosconfig ={
                        headers:{
                            "Content-Type": "application/json",
                            "Authorization": `Bearer ${currenttoken}`
                        }
                    }
                    const response = await axios.post(`${config.server_url}manual_client/alert_displayed/`,
                        {    
                            alert_id: parseInt(alert_id),
                        },axiosconfig);
                    var responseData = response.data;
                } else {
                    const response = await axios.post(`${config.server_url}alert_displayed/`,
                    {
                        alert_id: parseInt(alert_id),
                        logonName: config.logon_name,
                        computerName: config.machine_name,
                    });
                    var responseData = response.data;
                }
                console.log("Alert Displayed Response:", responseData);
            } catch (error) {
                // Handle errors if any
                logger.log('Error alert_displayed function: ',error)
                console.error('Error:', error);
            }
        } else {
            logger.log('Invalid alertId in alert_displayed function..')
            console.error('Error: Invalid alertId');
        }
    } catch(error) {
        logger.log('Error in alert_displayed function: ',error)
        console.error('Error in alert_displayed function: ',error)
    }
}

async function show_alerts(append_open_windows,get_open_windows,remove_from_open_windows)
{
    try {
        console.log("Calling client polling api");
        var response_data=' ';

        let axiosconfig ={
            headers:{
                "Content-Type": "application/json",
                "Authorization": `Bearer ${currenttoken}`
            }
        }

        if (currenttoken!==' ') {
            const post_data = {
                computerName: "local",
            }
            const response = await axios.post(`${config.server_url}manual_client/client_polling/`, post_data, axiosconfig);
            // console.log("Response Data......manual_login",response);
            response_data = response.data; 
            
        } else {
            const post_data = {
                logonName: config.logon_name,
                // method: "POST",
                // header: headerslist,            
                computerName: config.machine_name,
            }
            const response = await axios.post(`${config.server_url}client_polling/`, post_data);
            // console.log("Response Data......POST",response.data);
            response_data = response.data;   
            
            
        }
        // if no alerts found, return 
        if (response_data.status==false){
            logger.log('No alerts Found')
            console.log("No alerts Found");
            return;
        }

        // if alerts found, display them
        const fullResponse = response_data.data;
        const alert_type = fullResponse[0].alert_details.alert_type;
        // console.log("Full Response.................",fullResponse)

        if (alert_type=="TickerAlert"){
            CreateTickerAlert(fullResponse[0],append_open_windows,get_open_windows,remove_from_open_windows);
        }
        else{ 
            createPopupWindow(fullResponse[0],append_open_windows,get_open_windows,remove_from_open_windows);
        }

        // send alert displayed request to server
        alert_displayed(fullResponse[0].alert_id);

        
        
    } catch(error) {
        logger.log('Error in show alerts function: ', error)
        console.error('Error in show alerts function: ', error)
    }

}








