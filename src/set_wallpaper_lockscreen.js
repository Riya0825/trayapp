const axios = require('axios');
const config = require('../config.json');
const path = require('path');
const fs = require("fs");
const https = require('https');
const Registry = require("winreg");
const electron = require("electron");
const logger = require('../logger');
const os = require('os');
const http = require("http");
const url = require('url');
const { URL } = require('url');
const agent = new https.Agent({
    rejectUnauthorized: false,
    });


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
module.exports = {
    changeWallpaperLockscreen,
    deleteLockscreenRegistry
}

async function getWallpaper() {
    const wallpaper = await import('wallpaper');
    return wallpaper.getWallpaper();
}
async function wallpaper(imagePath, wallpapersPosition) {
    try {
        const keyPath = "\\Control Panel\\Desktop";
        const regKey = new Registry({
            hive: Registry.HKCU,
            key: keyPath,
        });

        regKey.set("Wallpaper", Registry.REG_SZ, imagePath, (err) => {
            if (err) {
                console.error('Error setting wallpaper:', err);
                return;
            }
            console.log('Wallpaper path set successfully:', imagePath);

            // Optional: Set other registry keys like WallpaperStyle and TileWallpaper
            regKey.set("WallpaperStyle", Registry.REG_SZ, '2', (err) => {
                if (err) {
                    console.error('Error setting WallpaperStyle:', err);
                    return;
                }
                console.log('WallpaperStyle set successfully.');
            });

            regKey.set("TileWallpaper", Registry.REG_SZ, '0', (err) => {
                if (err) {
                    console.error('Error setting TileWallpaper:', err);
                    return;
                }
                console.log('TileWallpaper set successfully.');
            });

            // Refresh the desktop to apply changes
            // Example using PowerShell:
            // exec(`RUNDLL32.EXE user32.dll,UpdatePerUserSystemParameters`);
            // Or using PowerShell as shown earlier.
        });

    } catch (error) {
        console.error('Error setting wallpaper:', error);
    }
}
async function setWallpaper(imagePath, wallpapers_position) {
    try {
        const wallpaper = await import('wallpaper');

        switch (wallpapers_position) {
            case 'center':
                await wallpaper.setWallpaper(imagePath, { scale: 'center' });
                console.log('✅ Wallpaper set successfully with center scale.');
                return { success: true, message: 'Wallpaper set with center scale.' };

            case 'tile':
                await wallpaper.setWallpaper(imagePath, { scale: 'tile' });
                console.log('✅ Wallpaper set successfully with tile scale.');
                return { success: true, message: 'Wallpaper set with tile scale.' };

            case 'stretch':
                await wallpaper.setWallpaper(imagePath, { scale: 'stretch' });
                console.log('✅ Wallpaper set successfully with stretch scale.');
                return { success: true, message: 'Wallpaper set with stretch scale.' };

            case 'fill':
                await wallpaper.setWallpaper(imagePath, { scale: 'fill' });
                console.log('✅ Wallpaper set successfully with fill scale.');
                return { success: true, message: 'Wallpaper set with fill scale.' };

            case 'fit':
                await wallpaper.setWallpaper(imagePath, { scale: 'fit' });
                console.log('✅ Wallpaper set successfully with fit scale.');
                return { success: true, message: 'Wallpaper set with fit scale.' };

            case 'span':
                await wallpaper.setWallpaper(imagePath, { scale: 'span' });
                console.log('✅ Wallpaper set successfully with span scale.');
                return { success: true, message: 'Wallpaper set with span scale.' };

            default:
                await wallpaper.setWallpaper(imagePath);
                console.log('✅ Wallpaper set successfully with default scale.');
                return { success: true, message: 'Wallpaper set with default scale.' };
        }

    } catch (error) {
        console.error('❌ Error in setWallpaper function:', error);
        return { success: false, message: 'Failed to set wallpaper', error: error.message };
    }
}
// async function setWallpaper(imagePath) 
// {
//     try {
//         const wallpaper = await import('wallpaper');
//         let displays = electron.screen.getAllDisplays();
//         console.log("All Displays.....",displays)
//         // Set wallpaper for each display
//         for (const display of displays) {
//             console.log("display id",display.id)
//             await wallpaper.setWallpaper(imagePath,{ screen: display.id });
//             console.log(`Wallpaper set successfully for display ${display.id}.`);
//         }
//         console.log('Wallpaper set successfully on all displays.');
//     } catch (error) {
//         logger.log('Error in Set WallPaper function: ', error)
//         console.error('Error of Set WallPaper function: ', error);
//     }
// }


function setLockscreen(image_path) 
{
    try {
        const key = new Registry({
        hive: Registry.HKLM, // HKEY_LOCAL_MACHINE
        key: "\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\PersonalizationCSP",
        });
    
        key.create((error) => {
        if (error) {
            logger.log('Error creating registry key: ', error)
            console.error("Error creating registry key:", error);
            return;
        }
    
        console.log("Registry key created.");
    
        const imagePath = new Registry({
            hive: Registry.HKLM,
            key: "\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\PersonalizationCSP",
            // value: "LockScreenImagePath",
        });
    
        const imageUrl = new Registry({
            hive: Registry.HKLM,
            key: "\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\PersonalizationCSP",
            // value: "LockScreenImageUrl",
        });
    
        const imageStatus = new Registry({
            hive: Registry.HKLM,
            key: "\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\PersonalizationCSP",
            // value: "LockScreenImageStatus",
        });
    
        imagePath.set(
            "LockScreenImagePath",
            Registry.REG_SZ,
            image_path,
            (error) => {
            if (error) {
                logger.log('Error setting LockScreenImagePath: ', error)
                console.error("Error setting LockScreenImagePath:", error);
                return;
            }
    
            console.log("LockScreenImagePath set.");
            }
        );
    
        imageUrl.set("LockScreenImageUrl", Registry.REG_SZ, image_path, (error) => {
            if (error) {
                logger.log('Error setting LockscreenImageUrl: ', error)
                console.error("Error setting LockScreenImageUrl:", error);
                return;
            }
    
            console.log("LockScreenImageUrl set.");
        });
    
        imageStatus.set("LockScreenImageStatus", Registry.REG_DWORD, 1, (error) => {
            if (error) {
                logger.log('Error setting LockScreenImageStatus: ', error)
                console.error("Error setting LockScreenImageStatus:", error);
                return;
            }
    
            console.log("LockScreenImageStatus set.");
        });
        });
    } catch (error) {
        logger.log('Error of SetLockScreen function: ', error)
        console.error('Error of SetLockScreen function:', error);
    }
}

async function deleteLockscreenRegistry() 
{
    try {
        const key = new Registry({
            hive: Registry.HKLM, // HKEY_LOCAL_MACHINE
            key: "\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\PersonalizationCSP",
        });

        // Delete the registry key and all its values recursively
        key.destroy((error) => {
            if (error) {
                logger.log('Error deleting registry key: ', error)
                console.error("Error deleting registry key:", error);
                return;
            }

            console.log("Registry key deleted.");
        });
    } catch (error) {
        logger.log('Error of deleteLockscreenRegistry function: ',error)
        console.error('Error of deleteLockscreenRegistry function: ',error)
    }
}

async function setWallpaperImage(imagePath) 
{
    try {
        await setWallpaper(imagePath);
        await getWallpaper();
        console.log('Wallpaper set successfully.');
    } catch (error) {
        logger.log('Error of set wallpaper image function: ', error)
        console.error('Error of set wallpaper image function: ', error);
    }
}

function downloadImageForWallpaper(url, wallpaperdestinationFolder, filename, wallpapers_position) 
{     const agent = new https.Agent({
        rejectUnauthorized: false, // Disable SSL certificate validation
       });
    const parsedUrl = new URL(url);
    const protocol = parsedUrl.protocol === 'https:' ? https : http;

    // Create a write stream to save the image data
    const file = fs.createWriteStream(path.join(wallpaperdestinationFolder, filename));

    // Send a GET request to the image URL
    const request = protocol.get(url, { agent }, (response) => {
        // Pipe the image data to the file stream
        response.pipe(file);

        // Close the file stream when the download is complete
        file.on('finish', async () => {
            file.close();
            console.log('Image downloaded successfully.');
            
            // Determine setting type based on image path
            const image_path = path.join(wallpaperdestinationFolder, filename);
            await setWallpaper(image_path, wallpapers_position);
            // await wallpaper(image_path, wallpapers_position);
        });
    }).on('error', (err) => {
        // Handle errors during the download
        logger.log('Error downloading the wallpaper image: ', err)
        console.error('Error downloading image:', err);
    });
}

function downloadImageForLockscreen(url, lockscreendestinationFolder, filename) {
    const agent = new https.Agent({
        rejectUnauthorized: false, // Disable SSL certificate validation
      });
    const parsedUrl = new URL(url);
    const protocol = parsedUrl.protocol === 'https:' ? https : http;
  
    // Create a write stream to save the image data
    const file = fs.createWriteStream(path.join(lockscreendestinationFolder, filename));
  
    // Send a GET request to the image URL with the custom agent
    const request = protocol.get(url, { agent }, (response) => {
        // Pipe the image data to the file stream
        response.pipe(file);
        

        // Close the file stream when the download is complete
        file.on('finish', async () => {
            file.close();
            console.log('Image downloaded successfully.');
            const image_path = `"${lockscreendestinationFolder}\\${filename}"`;
            console.log("image path........",image_path)

            // setLockscreen(image_path);

        });
    }).on('error', (err) => {
        // Handle errors during the download
        logger.log('Error downloading Lockscreen Image: ', err)
        console.error('Error downloading Lockscreen Image: ', err);
    });
}

// async function changeWallpaperLockscreen() 
// {
//     try {
//         // const response1 = await axios.get(`https://devbe.qcomm.co/download_wallpaper/?logonName=tejveer`);
//         const response1 = await axios.get(`${config.server_url}download_wallpaper/?logonName=${config.logon_name}`);
//         const responseData1 = response1.data;  
//         console.log("Response of wallpaper and lockscreen",responseData1)     
//         if (responseData1.status===true) 
//         {
//             console.log("Entered in changeWallpaperLockScreen......")
//             const Download_WallPaper = responseData1.data;
//             const wallpapers_imageurl = Download_WallPaper.walpapers.image_url;
//             const wallpapers_position = Download_WallPaper.walpapers.position;
//             const lockscreen_imageurl = Download_WallPaper.lockscreens[0];

//             // Define filenames for the wallpaper and lock screen images
//             let wallpaperFilename, lockscreenFilename;
            
//             if (wallpapers_imageurl || lockscreen_imageurl) {
//                 // Function to extract file name with extension
//                 function getFileNameWithExtension(url) {
//                     return url.split('/').pop();
//                 }

//                 if (wallpapers_imageurl) {
//                     // Extract file name with extensions
//                     wallpaperFilename = getFileNameWithExtension(wallpapers_imageurl);
//                     // const destinationFolder = path.join(process.cwd());
//                     const destinationFolder = 'C:\\Users\\Public\\QcommClient';
//                     const wallpaperFilepath = `"${destinationFolder}\\${wallpaperFilename}"`;
//                     // const wallpaperFilepath = path.join(destinationFolder, wallpaperFilename);
//                     console.log("wallpaper path",wallpaperFilepath)
//                     console.log("wallpaper path",wallpaperFilename)

                    
//                     // Check if wallpaperFilename exists in the destination folder
//                     if (fs.existsSync(wallpaperFilepath) ) {
//                         console.log(`Wallpaper file ${wallpaperFilename} exists.`);
//                     }
//                     else {
//                         downloadImageForWallpaper(wallpapers_imageurl, destinationFolder, wallpaperFilename, wallpapers_position);  
//                     }
//                 }
//                 else {
//                     console.log("No wallpaper url")
//                 }

//                 if (lockscreen_imageurl) {
//                     // Extract file name with extensions
//                     lockscreenFilename = getFileNameWithExtension(lockscreen_imageurl);
//                     // const destinationFolder = path.join(process.cwd());
//                     const destinationFolder = 'C:\\Users\\Public\\QcommClient';
//                     // const lockscreenFilepath = path.join(destinationFolder, lockscreenFilename);
//                     const lockscreenFilepath = `"${destinationFolder}\\${lockscreenFilename}"`;

//                     // Check if lockscreenFilename exists in the destination folder
//                     if (fs.existsSync(lockscreenFilepath)) {
//                         console.log(`Lockscreen file ${lockscreenFilename} exists.`);
//                     } 
//                     else {
//                         downloadImageForLockscreen(lockscreen_imageurl, destinationFolder, lockscreenFilename);   
//                     }
//                 }
//                 else {
//                     console.log("No Lockscreen url")
//                 }

                
//             } else {
//                 console.log("Both wallpapers and lockscreen image URLs are undefined")
//             }
//         }
//         else {
//             console.log("Status is false")
//         }
//     } catch (error) {
//         logger.log('Error in change wallpaper and lockscreen function: ', error)
//         console.error('Error in change wallpaper and lockscreen function: ', error)
//     }
// }


async function changeWallpaperLockscreen() {
    try {
      // Fetch wallpaper and lockscreen data using the custom https agent
      const agent = new https.Agent({
        rejectUnauthorized: false,
      });
      const response1 = await axios.get(`${config.server_url}download_wallpaper/?logonName=${systemusername}`, {
        // httpsAgent: agent,  // Pass the custom https agent here
      });
  
      const responseData1 = response1.data;
      console.log("Response of wallpaper and lockscreen:", responseData1);
  
      if (responseData1.status === true) {
        console.log("Entered in changeWallpaperLockScreen...");
  
        // Extract wallpaper and lockscreen data
        const Download_WallPaper = responseData1.data;
        const wallpapers_imageurl = Download_WallPaper.walpapers.image_url;
        const wallpapers_position = Download_WallPaper.walpapers.position;
        const lockscreen_imageurl = Download_WallPaper.lockscreens[0];

            // Define filenames for the wallpaper and lock screen images
            let wallpaperFilename, lockscreenFilename;

            if (wallpapers_imageurl || lockscreen_imageurl) {
                // Function to extract file name with extension
                function getFileNameWithExtension(url, logonName) {
                    const fileName = url.split('/').pop();
                    return `${logonName}${fileName}`;
                    // return url.split('/').pop();
                }

                if (wallpapers_imageurl) {
                    // Extract file name with extensions
                    wallpaperFilename = getFileNameWithExtension(wallpapers_imageurl,systemusername);
                    const wallpaperdestinationFolder = path.join(__dirname, '..', 'PublicImages', 'wallpaper');

                    const wallpaperFilepath = path.join(wallpaperdestinationFolder, wallpaperFilename);
                    console.log("wallpaper path", wallpaperFilepath);
                    console.log("wallpaper filename", wallpaperFilename);

                    // Check if wallpaperFilename exists in the destination folder
                    if (fs.existsSync(wallpaperFilepath)) {
                        console.log(`Wallpaper file ${wallpaperFilename} exists.`);
                    } else {
                        downloadImageForWallpaper(wallpapers_imageurl, wallpaperdestinationFolder, wallpaperFilename, wallpapers_position);
                    }
                } else {
                    console.log("No wallpaper url")
                }

                if (lockscreen_imageurl) {
                    // Extract file name with extensions
                    // lockscreenFilename = getFileNameWithExtension(lockscreen_imageurl,config.logon_name);
                    lockscreenFilename = "lockscreen.jpg"

                    const lockscreendestinationFolder = path.join(__dirname, '..', 'PublicImages', 'lockscreen');

                    const lockscreenFilepath = path.join(lockscreendestinationFolder, lockscreenFilename);
                    downloadImageForLockscreen(lockscreen_imageurl, lockscreendestinationFolder, lockscreenFilename);


                    // // Check if lockscreenFilename exists in the destination folder
                    // if (fs.existsSync(lockscreenFilepath)) {
                    //     console.log(`Lockscreen file ${lockscreenFilename} exists.`);
                    // } else {
                    //     downloadImageForLockscreen(lockscreen_imageurl, lockscreendestinationFolder, lockscreenFilename);
                    // }
                } else {
                    console.log("No Lockscreen url")
                }
            } else {
                console.log("Both wallpapers and lockscreen image URLs are undefined")
            }
        } else {
            console.log("Status is false")
        }
    } catch (error) {
        console.error('Error in change wallpaper and lockscreen function: ', error);
    }
}