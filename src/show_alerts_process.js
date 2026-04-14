const { app, BrowserWindow, screen, ipcMain } = require('electron');

const config = require('../config.json');

const axios = require('axios');

const path = require('path');

const { get } = require('http');

const sound = require("sound-play");

const logger = require('../logger');

const { exec } = require('child_process');

const util = require('util');

const execPromise = util.promisify(exec);

const fs = require("fs");

const jwt = require('jsonwebtoken');

const os = require('os');

const https = require('https');

// const { get_open_windows } = require('../main');

const agent = new https.Agent({

    rejectUnauthorized: false,

});

// const cssContent = require('../bootstrap.min.css');

// const {unRegisterAlerts} = require('../main');

let systemusername;

// Function to get the logon username

function getLogonUsername() {

    // Use config logon_name instead of system username

    const config = require('../config.json');

    systemusername = config.logon_name || 'alex'; // Default to 'alex' if not set

    console.log('Using configured username:', systemusername)

    return systemusername;  // Returns the configured logon username

}



getLogonUsername()

let systemhostname;

function getLogonHostname() {

    systemhostname = os.hostname();

    console.log(systemhostname)

    return systemhostname;  // Returns the system's logon username

}

getLogonHostname()



module.exports = {

    show_alerts,

    retrive_alert,

    close_ticker_alert,

    buildTickerWindowHtml



}



function buildTickerWindowHtml(baseHtml, mergedText, alertIdForClose) {



    // Replace <p> content with merged alerts

    let updatedHTML = baseHtml.replace(

        /<p[^>]*>(.*?)<\/p>/,

        `<p>${mergedText}</p>`

    );



    // Inject alert id into close button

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



async function retrive_alert(alert_id, append_open_windows, get_open_windows, remove_from_open_windows) {



    try {

        // Create a custom https agent to bypass SSL verification

        const agent = new https.Agent({

            rejectUnauthorized: false,  // Disable SSL certificate validation

        });



        // Make an axios GET request to retrieve the alert data with the custom https agent

        const response = await axios.get(

            `${config.server_url}client_history/${alert_id}/?logonName=${systemusername}`,

            // { httpsAgent: agent }  // Pass the custom httpsAgent here

        );



        const responseData = response.data;

        const fullResponse = responseData.data;



        // console.log('Full Response**************:', fullResponse);



        const alert_type = fullResponse.alert_details.alert_type;

        if (alert_type == "TickerAlert") {

            CreateTickerAlert(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows);

        }

        else {

            createPopupWindow(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows);

        }

    } catch (error) {

        logger.log('Error in retrieve alert function: ', error)

        console.error('Error in retrieve alert function: ', error)

    }

}


















































































































































async function createPopupWindow(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows) {

    try {

        const agent = new https.Agent({

            rejectUnauthorized: false,  // Disable SSL certificate validation

        });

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

        // console.log("******************************", alertData.body);

        const html = fullResponse.alert_details.html;

        console.log("HTML:", html);

        const auto_close = fullResponse.alert_details.auto_close;

        const auto_close_time = fullResponse.alert_details.auto_close_time;

        const allow_manual_close = fullResponse.alert_details.allow_manual_close;

        const alert_type = fullResponse.alert_details.alert_type;

        const position = fullResponse.alert_details.position;

        const screen_mode = fullResponse.alert_details.fullscreen;

        var height = fullResponse.alert_details.height;

        console.log("Popup Alert Height::: ", height);



        var width = fullResponse.alert_details.width;

        console.log("Popup Alert Width:::  ", width);



        const alertId = fullResponse.alert_id;

        const high_priority = fullResponse.alert_details.high_priority;





        // width will be in vw and height will be in vh, so we need to convert them to pixels

        var screen_height = screen.getPrimaryDisplay().workAreaSize.height;

        var screen_width = screen.getPrimaryDisplay().workAreaSize.width;



        console.log("SCreen height", screen_height)

        console.log("SCreen width", screen_width)





        width = (width * screen_width) / 100;

        height = (height * screen_height) / 100;

        //convert width and height to integer



        width = parseInt(width);

        console.log("pixel width", width)

        height = parseInt(height);

        console.log("pixel height", height)

        console.log("Auto Close time", auto_close_time)







        const newWindow = new BrowserWindow({

            width: parseInt(width) || 800,

            height: parseInt(height) || 600,

            // alwaysOnTop: high_priority,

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



        var show_event_name = `Show ${alert_type}`;

        var close_event_name = `Closed ${alert_type}`;





        if (alert_type !== 'SurveyAlert') {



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

            console.log("LOgon name: ", systemusername)





            const response = await axios.post(`${config.server_url}client_event/`,

                {

                    alert_id: parseInt(alertId),

                    logon_name: systemusername,

                    // logon_name: 'riyac',

                    event_name: show_event_name,

                },

                // { httpsAgent: agent }  

            );

            const responseData = response.data;

            console.log("Client Event Response:", responseData);

        }



        else {

            console.log("LOgon name: ", systemusername)

            newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);

            const response = await axios.post(`${config.server_url}client_event/`,

                {

                    alert_id: parseInt(alertId),

                    logon_name: systemusername,

                    // logon_name: 'riyac',

                    event_name: show_event_name,

                },

                // { httpsAgent: agent }  

            );

            const responseData = response.data;

            console.log("Client Event Response:", responseData);

        }

        // newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);

        newWindow.on('ready-to-show', () => {



            sound.play("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\sounds\\2.mp3");



            newWindow.show();

            // newWindow.focus();

        });



        newWindow.on("closed", () => {



            console.log("Popup alert closed manually");



            remove_from_open_windows(newWindow);



        });



        if (high_priority) {

            newWindow.setAlwaysOnTop(true, 'normal');

        }





        // if auto close is enabled, close the window after the specified time

        if (auto_close) {

            setTimeout(async () => {

                if (newWindow.isDestroyed()) {

                    // newWindow.focus();

                    return;

                }

                else {

                    remove_from_open_windows(newWindow);

                    newWindow.close();

                    // newWindow.focus();

                    const response = await axios.post(`${config.server_url}client_event/`,

                        {

                            alert_id: parseInt(alertId),

                            logon_name: systemusername,

                            // logon_name: 'riyac',

                            event_name: close_event_name,

                        },

                        // { httpsAgent: agent }

                    );

                    const responseData = response.data;

                    console.log("Client Event Response:", responseData);

                }

            }, auto_close_time * 60 * 1000);

        }



        // setting the position of the window

        const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

        if (screen_mode === "window") {

            switch (position) {

                case "top-left":

                    // newWindow.setPosition(0, 0);

                    var all_windows = get_open_windows();

                    //filter objects with top-left position

                    const top_left_windows = all_windows.filter(window => window.position == "top-left");

                    //if no windows with top-left position, set position to 0,0

                    if (top_left_windows.length == 0) {

                        newWindow.setPosition(0, 0);

                    }

                    //if windows with top-left position, set position to 20 pixels right and 20 pixels down

                    else {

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

                    // newWindow.setPosition(screenWidth - width, 0);

                    var all_windows = get_open_windows();

                    //filter objects with top-right position

                    const top_right_windows = all_windows.filter(window => window.position == "top-right");

                    //if no windows with top-right position, set position to screenWidth-width,0

                    if (top_right_windows.length == 0) {

                        newWindow.setPosition(screenWidth - width, 0);

                    }

                    //if windows with top-right position, set position to 20 pixels left and 20 pixels down

                    else {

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

                    // newWindow.setPosition(0, screenHeight - height);

                    var all_windows = get_open_windows();

                    //filter objects with bottom-left position

                    const bottom_left_windows = all_windows.filter(window => window.position == "bottom-left");

                    //if no windows with bottom-left position, set position to 0,screenHeight-height

                    if (bottom_left_windows.length == 0) {

                        newWindow.setPosition(0, screenHeight - height);

                    }

                    //if windows with bottom-left position, set position to 20 pixels right and 20 pixels up

                    else {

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

                    // newWindow.setPosition(screenWidth - width, screenHeight - height);

                    var all_windows = get_open_windows();

                    //filter objects with bottom-right position

                    const bottom_right_windows = all_windows.filter(window => window.position == "bottom-right");

                    //if no windows with bottom-right position, set position to screenWidth-width,screenHeight-height

                    if (bottom_right_windows.length == 0) {

                        newWindow.setPosition(screenWidth - width, screenHeight - height);

                    }

                    //if windows with bottom-right position, set position to 20 pixels left and 20 pixels up

                    else {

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

                    // newWindow.center();

                    var all_windows = get_open_windows();

                    //filter objects with center position

                    const center_windows = all_windows.filter(window => window.position == "center");

                    //if no windows with center position, set position to center

                    if (center_windows.length == 0) {

                        newWindow.center();

                    }

                    //if windows with center position, set position to 20 pixels right and 20 pixels down

                    else {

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

        }

        else {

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

    } catch (error) {

        logger.log('Error in createPopupWindow function: ', error)

        console.error('Error in createPopupWindow function: ', error)

    }



}



// function removeTickerById(position, alert_id, get_open_windows, remove_from_open_windows) {



//     const current_windows = get_open_windows();

//     const current_ticker = current_windows.find(

//         w => w.alert_type === "TickerAlert" && w.position === position

//     );



//     if (!current_ticker) return;

//     if (current_ticker.window.isDestroyed()) return;



//     current_ticker.contents = current_ticker.contents.filter(

//         item => item.alert_id !== alert_id

//     );



//     if (current_ticker.contents.length === 0) {

//         remove_from_open_windows(current_ticker.window);

//         current_ticker.window.close();

//         return;

//     }



//     const baseHTML = current_ticker.base_html;



//     const textArray = current_ticker.contents.map(item => {

//         const match = item.html.match(/<p>(.*?)<\/p>/);

//         return match ? match[1] : "";

//     });



//     const mergedText = textArray.join(" &nbsp;&nbsp;&nbsp; ");



//     const updatedHTML = baseHTML.replace(

//         /<p>(.*?)<\/p>/,

//         `<p>${mergedText}</p>`

//     );



//     current_ticker.window.loadURL(

//         `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`

//     );

// }



// function removeTickerById(position, alert_id, get_open_windows, remove_from_open_windows) {



//     const all_windows = get_open_windows();



//     const ticker = all_windows.find(

//         w => w.alert_type === "TickerAlert" && w.position === position

//     );



//     if (!ticker) return;



//     // Remove specific alert from contents

//     ticker.contents = ticker.contents.filter(

//         item => item.alert_id !== alert_id

//     );



//     // If no content left → close window

//     if (ticker.contents.length === 0) {

//         if (!ticker.window.isDestroyed()) {

//             ticker.window.close();

//         }

//         remove_from_open_windows(ticker.window);

//         return;

//     }



//     // Re-merge remaining content

//     const textArray = ticker.contents.map(item => {

//         const match = item.html.match(/<p>(.*?)<\/p>/);

//         return match ? match[1] : "";

//     });



//     const mergedText = textArray.join(" &nbsp;&nbsp;&nbsp; ");



//     const updatedHTML = ticker.base_html.replace(

//         /<p>(.*?)<\/p>/,

//         `<p>${mergedText}</p>`

//     );



//     ticker.window.loadURL(

//         `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`

//     );

// }



// async function removeTickerById(position, alert_id, get_open_windows, remove_from_open_windows) {



//     const all_windows = get_open_windows();



//     const ticker = all_windows.find(

//         w => w.alert_type === "TickerAlert" && w.position === position

//     );



//     if (!ticker) return;



//     // Remove specific alert from contents

//     ticker.contents = ticker.contents.filter(

//         item => item.alert_id !== alert_id

//     );



//     // If no content left → close window

//     if (ticker.contents.length === 0) {



//         try {

//             if (position === "bottom") {

//                 await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);

//                 console.log("unregisterBottom.exe executed");

//             } 

//             else if (position === "top") {

//                 await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterTop.exe"`);

//                 console.log("unregisterTop.exe executed");

//             }

//         } catch (err) {

//             console.error("Error executing unregister exe:", err);

//         }



//         if (!ticker.window.isDestroyed()) {

//             ticker.window.close();

//         }



//         remove_from_open_windows(ticker.window);

//         return;

//     }



//     // Re-merge remaining content with consistent separator logic (only between visible, not paused tickers)

//     // const textArray = ticker.contents.map(item => {

//     //     const match = item.html.match(/<p>(.*?)<\/p>/);

//     //     return {

//     //         text: match ? match[1] : "",

//     //         paused: item.paused || false,

//     //         alert_id: item.alert_id,

//     //         allow_manual_close: item.allow_manual_close

//     //     };

//     // });



//     const textArray = ticker.contents.map(item => {

//         return {

//             html: item.html,

//             paused: item.paused || false

//         };

//     });



//     let mergedText = "";

//     let visibleCount = 0;

//     // textArray.forEach((item) => {

//     //     if (!item.paused) {

//     //         if (visibleCount > 0) {

//     //             mergedText += " &nbsp;&nbsp; • &nbsp;&nbsp; "; // same separator as CreateTickerAlert

//     //         }

//     //         mergedText += item.text;

//     //         visibleCount++;

//     //     }

//     // });



//     textArray.forEach((item) => {



//         if (!item.paused) {



//             if (visibleCount > 0) {

//                 mergedText += " &nbsp;&nbsp; • &nbsp;&nbsp; ";

//             }



//             mergedText += item.html;



//             if (item.allow_manual_close) {



//                 mergedText += item.html;



//             }



//             visibleCount++;

//         }



//     });







//     const updatedHTML = ticker.base_html.replace(

//         /<p>(.*?)<\/p>/,

//         `<p>${mergedText}</p>`

//     );



//     ticker.window.loadURL(

//         `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`

//     );

// }



async function removeTickerById(position, alert_id, get_open_windows, remove_from_open_windows) {



    const all_windows = get_open_windows();



    const ticker = all_windows.find(

        w => w.alert_type === "TickerAlert" && w.position === position

    );



    if (!ticker) return;



    ticker.contents = ticker.contents.filter(

        item => item.alert_id !== alert_id

    );



    // close ticker if empty

    if (ticker.contents.length === 0) {



        try {



            if (position === "bottom") {

                await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);

            }



            else if (position === "top") {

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



    // merge only <p> content

    const textArray = ticker.contents.map(item => {



        const match = item.html.match(/<p[^>]*>(.*?)<\/p>/);



        if (match) return match[1];



        return item.html;



    });



    const mergedText = textArray.join(" &nbsp;&nbsp; • &nbsp;&nbsp; ");



    const closeTargetId = ticker.contents[0].alert_id;

    const updatedHTML = buildTickerWindowHtml(ticker.base_html, mergedText, closeTargetId);



    ticker.window.loadURL(

        `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`

    );



}



async function close_ticker_alert(position, alert_id, get_open_windows, remove_from_open_windows) {

    await removeTickerById(position, alert_id, get_open_windows, remove_from_open_windows);

}





async function CreateTickerAlert(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows) {



    try {



        console.log("Creating Ticker Alert");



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



        // const existingTicker = ticker_windows.find(w => w.position === position);

        const existingTicker = ticker_windows.find(

            w => w.position === position && !w.window.isDestroyed()

        );





        const crossButton = alert_details.cross_button;



        // const has_close_button = crossButtonMatch

        //     ? crossButtonMatch[1] === "true"

        //     : false;



        // -------------------------

        // MERGE EXISTING TICKER

        // -------------------------



        if (existingTicker) {



            existingTicker.contents.push({

                alert_id: alert_id,

                html: html,

                has_close_button: crossButton

            });



            // If new alert has close button but base html does not

            if (crossButton === true && existingTicker.has_close_button === false) {



                existingTicker.base_html = html; // switch template

                existingTicker.has_close_button = true;



            }



            const textArray = existingTicker.contents.map(item => {



                const match = item.html.match(/<p[^>]*>(.*?)<\/p>/);



                if (match) return match[1];



                return item.html;



            });



            // const textArray = existingTicker.contents.map(item => {



            //     const match = item.html.match(/<p>(.*?)<\/p>/);



            //     let text = match ? match[1] : "";



            //     if(item.has_close_button){

            //         text += ` <span style="cursor:pointer;font-weight:bold;margin-left:10px"

            //         onclick="close_alert(${item.alert_id})">✖</span>`;

            //     }



            //     return text;



            // });



            const mergedText = textArray.join(" &nbsp;&nbsp; • &nbsp;&nbsp; ");



            const closeTargetId = existingTicker.contents[0].alert_id;

            const updatedHTML = buildTickerWindowHtml(existingTicker.base_html, mergedText, closeTargetId);



            existingTicker.window.loadURL(

                `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`

            );



            if (auto_close) {



                setTimeout(() => {



                    removeTickerById(

                        position,

                        alert_id,

                        get_open_windows,

                        remove_from_open_windows

                    );



                }, auto_close_time * 60 * 1000);



            }



            return;



        }



        // -------------------------

        // CREATE NEW TICKER

        // -------------------------



        const newWindow = new BrowserWindow({



            width: parseInt(width),

            height: parseInt(height),



            frame: false,

            resizable: true,

            skipTaskbar: true,

            thickFrame: false,
            transparent: true,
            backgroundColor: '#00000000',



            icon: path.join(__dirname, "../assets/img/download.png"),



            webPreferences: {

                nodeIntegration: true,

                contextIsolation: false,

                backgroundThrottling: false,

                devTools: true

            }



        });



        const injectedHTML = buildTickerWindowHtml(html, html.match(/<p[^>]*>(.*?)<\/p>/)?.[1] || "", alert_id);



        newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(injectedHTML)}`);



        newWindow.on('ready-to-show', () => {



            sound.play("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\sounds\\2.mp3");



            newWindow.show();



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



        // exec(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\newRegisterCode.exe"`);



        if (auto_close) {



            setTimeout(() => {



                removeTickerById(

                    position,

                    alert_id,

                    get_open_windows,

                    remove_from_open_windows

                );



            }, auto_close_time * 60 * 1000);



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



    }



    catch (error) {



        console.error("CreateTickerAlert error:", error);



    }



}

// async function CreateTickerAlert(fullResponse, append_open_windows, get_open_windows, remove_from_open_windows) {

//     try {

//         const agent = new https.Agent({

//             rejectUnauthorized: false,  // Disable SSL certificate validation

//           });

//         console.log("Creating Ticker Alert");



//         const alert_id = fullResponse.alert_id;

//         const alert_details = fullResponse.alert_details;



//         const high_priority = true;

//         let html = alert_details.html;

//         const auto_close = alert_details.auto_close;

//         const cross_button = alert_details.cross_button;

//         const scroll_direction = alert_details.scroll_direction;

//         const allow_manual_close = alert_details.allow_manual_close;

//         const alert_title = alert_details.alert_title;

//         const body_text = alert_details.body_text;

//         const auto_close_time = alert_details.auto_close_time;

//         const alert_type = alert_details.alert_type;

//         const position = alert_details.position;



//         let full_content = `${alert_title} &nbsp ${body_text}`;



//         const width = screen.getPrimaryDisplay().workAreaSize.width;



//         // Calculate height as 7% of screen height

//         let height = (7 * screen.getPrimaryDisplay().workAreaSize.height) / 100;

//         height = parseInt(height);

//         // Finding previously opened ticker alerts

//         const all_windows = get_open_windows();

//         const ticker_windows = all_windows.filter(w => w.alert_type === "TickerAlert");



//         const existingTicker = ticker_windows.find(w => w.position === position);

//         console.log("Existing ticker for position", position, ":", existingTicker);





//         if (existingTicker) {



//             if (!existingTicker.contents) {

//                 existingTicker.contents = [];

//             }



//             existingTicker.contents.push({

//                 alert_id: alert_id,

//                 html: html,

//                 allow_manual_close: allow_manual_close,

//             });



//             // Always use stored base_html

//             const baseHTML = existingTicker.base_html;



//             // const textArray = existingTicker.contents.map(item => {

//             // const match = item.html.match(/<p>(.*?)<\/p>/);

//             //     return {

//             //         text: match ? match[1] : "",

//             //         paused: item.paused || false

//             //     };

//             // });



//             // const textArray = existingTicker.contents.map(item => {



//             // const match = item.html.match(/<p>(.*?)<\/p>/);



//             //     return {

//             //         text: match ? match[1] : "",

//             //         paused: item.paused || false,

//             //         alert_id: item.alert_id,

//             //         allow_manual_close: item.allow_manual_close

//             //     };

//             // });

//             const textArray = existingTicker.contents.map(item => {

//                 return {

//                     html: item.html,

//                     paused: item.paused || false

//                 };

//             });



//             let mergedText = "";

//             let visibleCount = 0;

//             textArray.forEach((item, index) => {

//                 if (!item.paused) {

//                     if (visibleCount > 0) {

//                         mergedText += " &nbsp;&nbsp; • &nbsp;&nbsp; "; // separator before this item

//                     }

//                     mergedText += item.html;

//                     visibleCount++;

//                 }

//             });



//             // If after merging, no content remains, close and remove the ticker window

//             if (existingTicker.contents.length === 0) {

//                 remove_from_open_windows(existingTicker.window);

//                 existingTicker.window.close();

//                 return;

//             }



//             const updatedHTML = baseHTML.replace(

//                 /<p>(.*?)<\/p>/,

//                 `<p>${mergedText}</p>`

//             );



//             existingTicker.window.loadURL(

//                 `data:text/html;charset=UTF-8,${encodeURIComponent(updatedHTML)}`

//             );



//             // 🔥 Timer for this alert

//             if (auto_close) {

//                 setTimeout(() => removeTickerById(position, alert_id,get_open_windows, remove_from_open_windows), auto_close_time * 60 * 1000);

//             }



//             return;

//         }



//         const newWindow = new BrowserWindow({

//             width: parseInt(width),

//             height: parseInt(height),

//             frame: false,

//             resizable: true,

//             skipTaskbar: true,

//             thickFrame: false,

//             icon: path.join(__dirname, "../assets/img/download.png"),

//             webPreferences: {

//                 nodeIntegration: true,

//                 contextIsolation: false,

//                 backgroundThrottling: false,

//                 devTools: true

//             }

//         });





//         // Finding same position ticker alerts

//         const same_position_ticker_windows = ticker_windows.filter(window => window.position == position);

//         const show_ticker_event_name = `Show ${alert_type}`;

//         const close_ticker_event_name = `Closed ${alert_type}`;





//         // Adding HTML content to the window

//         newWindow.loadURL(`data:text/html;charset=UTF-8,${encodeURIComponent(html)}`);

//         const response = await axios.post(`${config.server_url}client_event/`,



//             {

//                 alert_id: parseInt(alert_id),

//                 logon_name: systemusername,

//                 // logon_name: 'riyac',

//                 event_name: show_ticker_event_name,



//             },

//             //    { httpsAgent: agent }  

//         );

//         const responseData = response.data;

//         console.log("Client Event Response:", responseData);



//         newWindow.on('ready-to-show', () => {

//             sound.play("C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\sounds\\2.mp3");

//             newWindow.show();

//         });



//         newWindow.setAlwaysOnTop(true, 'normal');



//         // Position the window

//         let bottomPositionY;

//         if (same_position_ticker_windows.length > 0) {

//             const lastWindow = same_position_ticker_windows[same_position_ticker_windows.length - 1].window;

//             const lastWindowBounds = lastWindow.getBounds();

//             bottomPositionY = lastWindowBounds.y - height; // Position above the last window

//         } else {

//             bottomPositionY = position === "bottom" ? screen.getPrimaryDisplay().workAreaSize.height - height : 0;

//         }

//         newWindow.setTitle("TickerAlertBottom")

//         newWindow.setPosition(0, bottomPositionY);



//         exec(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\newRegisterCode.exe"`, (err, stdout, stderr) => {

//             if (err) {

//                 console.error(`Error executing the external executable: ${err}`);

//                 return;

//             }

//             console.log(`External executable output: ${stdout}`);

//         });





//         if (auto_close) {

//             setTimeout(() => 

//                 removeTickerById(

//                     position,

//                     alert_id,

//                     get_open_windows,

//                     remove_from_open_windows

//                 ),

//                 auto_close_time * 60 * 1000

//             );

//         }



//         // if (auto_close) {

//         //     setTimeout(async () => {



//         //         try {



//         //             // Call C executables based on position

//         //             if (position === 'bottom') {

//         //                 await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);

//         //                 console.log("unregisterBottom.exe executed");

//         //             } 

//         //             else if (position === 'top') {

//         //                 await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterTop.exe"`);

//         //                 console.log("unregisterTop.exe executed");

//         //             }



//         //             // Remove specific ticker content

//         //             removeTickerById(

//         //                 position,

//         //                 alert_id,

//         //                 get_open_windows,

//         //                 remove_from_open_windows

//         //             );



//         //         } catch (err) {

//         //             console.error("Error executing C unregister file:", err);

//         //         }



//         //     }, auto_close_time * 60 * 1000);

//         // }





//         // Adding window object to open windows list

//         append_open_windows({

//             window: newWindow,

//             position: position,

//             alert_type: alert_type,

//             base_html: html,

//             contents: [

//                 {

//                     alert_id: alert_id,

//                     html: html,

//                     allow_manual_close: allow_manual_close,

//                 }

//             ]

//         });

//     } catch (error) {

//         logger.log('Error in CreateTickerAlert function: ', error);

//         console.error('Error in CreateTickerAlert function: ', error);

//     }

// }







async function alert_displayed(alert_id) {

    try {

        if (alert_id) {

            try {

                const agent = new https.Agent({

                    rejectUnauthorized: false,  // Disable SSL certificate validation

                });

                const response = await axios.post(`${config.server_url}alert_displayed/`,

                    {

                        alert_id: parseInt(alert_id),

                        logonName: systemusername,

                        // logonName: 'riyac',

                        computerName: systemhostname,

                    },

                    // { httpsAgent: agent }  

                );

                const responseData = response.data;

                console.log("Alert Displayed Response:", responseData);

            } catch (error) {

                logger.log('Error alert_displayed function: ', error);

                console.error('Error:', error);

            }

        } else {

            logger.log('Invalid alertId in alert_displayed function..');

            console.error('Error: Invalid alertId');

        }

    } catch (error) {

        logger.log('Error in alert_displayed function: ', error);

        console.error('Error in alert_displayed function: ', error);

    }

}







async function show_alerts(append_open_windows, get_open_windows, remove_from_open_windows) {

    // console.log("🚨 Showing alert:", alertData.title, alertData.body);



    try {

        console.log("Calling client polling api");



        const post_data = {

            logonName: systemusername,

            // logonName: 'riyac',

            computerName: systemhostname,

        };

        const agent = new https.Agent({

            rejectUnauthorized: false,

        });

        // Make an axios POST request to the client polling API

        const response = await axios.post(`${config.server_url}client_polling/`, post_data, {

            // httpsAgent: agent,

        });



        const response_data = response.data;

        const alerts_to_stop = response_data.alerts_to_stop;

        console.log("Full polling response:", JSON.stringify(response_data, null, 2));

        console.log("alerts_to_stop:", alerts_to_stop);



        // if (response_data.status == false) {

        //     logger.log('No alerts Found');

        //     console.log("No alerts Found");

        //     return;

        // }



        const fullResponse = response_data.data;





        // console.log("Full Client Polling API Response:", JSON.stringify(response_data, null, 2));

        const open_windows = get_open_windows();

        //    console.log("Current open windows99999999999999999999999999999999999999:", open_windows);









        // Close any displayed ticker alert if the alert_id matches



        const ticker_windows = open_windows.filter(window => window.alert_type == "TickerAlert");



        // Debug: Print all open ticker window IDs and alerts_to_stop for troubleshooting

        // const openTickerIds = ticker_windows.map(w => w.alertId);

        const openTickerIds = [];



        open_windows.forEach(w => {

            if (w.alert_type === "TickerAlert" && w.contents) {

                w.contents.forEach(c => {

                    openTickerIds.push(c.alert_id);

                });

            }

        });



        console.log("All open ticker window IDs:", openTickerIds);

        console.log("All open ticker window IDs:", openTickerIds);

        console.log("alerts_to_stop:", alerts_to_stop);







        // console.log("Current ticker windows888888888888888888888888888888888888888:", ticker_windows);



        // for (const window of ticker_windows) {

        //     console.log("Checking window ID:", window.alertId);

        //     console.log("Matching against:", alerts_to_stop);



        //     if (alerts_to_stop.includes(window.alertId)) {

        //         console.log("Found matching alert to stop:", window.alertId);

        //         try {



        //             await execPromise(`"C:\\Program Files\\Qcomm\\resources\\app.asar.unpacked\\cCode\\unregisterBottom.exe"`);

        //             console.log(`Successfully executed unregisterBottom.exe for alertId: ${window.alertId}`);



        //             window.window.close();

        //             console.log(`Closed window for alertId: ${window.alertId}`);



        //             remove_from_open_windows(window.window);

        //             console.log(`Removed window from open_windows for alertId: ${window.alertId}`);



        //             const close_ticker_event_name = `Closed ${window.alert_type}`;

        //             await axios.post(`${config.server_url}client_event/`, {

        //                 alert_id: window.alertId,

        //                 // logon_name: systemusername,

        //                 logon_name: 'riyac',

        //                 event_name: close_ticker_event_name,

        //             },

        //             // { httpsAgent: agent }  

        //         );

        //             console.log("Closed matching ticker alert:", window.alertId);

        //         } catch (execError) {

        //             console.error(`Error executing unregisterBottom.exe for alertId ${window.alertId}:`, execError);

        //         }

        //     }

        // }



        for (const ticker of ticker_windows) {



            if (!ticker.contents) continue;



            for (const content of ticker.contents) {



                if (alerts_to_stop.includes(content.alert_id)) {



                    console.log("Removing ticker alert:", content.alert_id);



                    removeTickerById(

                        ticker.position,

                        content.alert_id,

                        get_open_windows,

                        remove_from_open_windows

                    );

                }

            }

        }

        // Check if fullResponse exists and has at least one element

        if (fullResponse && fullResponse.length > 0 && fullResponse[0].alert_details) {

            const alert_type = fullResponse[0].alert_details.alert_type;



            if (alert_type == "TickerAlert") {

                CreateTickerAlert(fullResponse[0], append_open_windows, get_open_windows, remove_from_open_windows);

            } else {

                createPopupWindow(fullResponse[0], append_open_windows, get_open_windows, remove_from_open_windows);

            }



            alert_displayed(fullResponse[0].alert_id);

        } else {

            console.log("No valid alerts found in the response.");

        }

    } catch (error) {

        logger.log('Error in show alerts function: ', error);

        console.error('Error in show alerts function: ', error);

    }

}