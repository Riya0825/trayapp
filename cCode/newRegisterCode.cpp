#include <iostream>
#include <windows.h>
#include <shellapi.h>
#include <string>


int GetWindowHeight(HWND hwnd) {
    RECT rect;
    GetWindowRect(hwnd, &rect);
    return rect.bottom - rect.top;
}
// Function to find the window by its title
HWND FindWindowByTitle(const std::wstring& title) {
    return FindWindowW(NULL, title.c_str());
}

int getTaskBarHeight() {
    RECT rect;
    HWND taskBar = FindWindowW(L"Shell_traywnd", NULL); // Ensure FindWindowW is used
    if (taskBar && GetWindowRect(taskBar, &rect)) {
        return rect.bottom - rect.top;
    }
    return -1; // Return -1 if taskbar not found
}
void RegisterAppBar(HWND hwndBottom, HWND hwndTop){

    int top_bar_x = 0;
    int top_bar_y = 0;
    int top_bar_width = 0;
    int top_bar_height = 0;

    int bottom_bar_x = 0;
    int bottom_bar_y = 0;
    int bottom_bar_width = 0;
    int bottom_bar_height = 0;

    APPBARDATA appBarData = { 0 };
    appBarData.cbSize = sizeof(APPBARDATA);

    if (hwndBottom) {
        DEVMODE dm = { 0 };
        dm.dmSize = sizeof(dm);
        EnumDisplaySettings(NULL, ENUM_CURRENT_SETTINGS, &dm);

        //get work area
        RECT work_area;
        SystemParametersInfo(SPI_GETWORKAREA, 0, &work_area, 0);

        
        int screen_height=dm.dmPelsHeight;
        int screen_width=dm.dmPelsWidth;
        std::cout << "Screen height: " << screen_height << std::endl;
        std::cout << "Screen width: " << screen_width << std::endl;


        int scaled_height = GetSystemMetrics(SM_CYSCREEN);
        int scaled_width = GetSystemMetrics(SM_CXSCREEN);
        std::cout << "Scaled height: " << scaled_height << std::endl;
        std::cout << "Scaled width: " << scaled_width << std::endl;


        float scaling_factor = (float) screen_height / (float) scaled_height;
        std::cout << "Scaling factor: " << scaling_factor << std::endl;


        int window_height=GetWindowHeight(hwndBottom);
        std::cout << "Window height: " << window_height << std::endl;


        int scaled_window_height = window_height * scaling_factor;
        std::cout << "Scaled window height: " << scaled_window_height << std::endl;

        int work_area_bottom = work_area.bottom;
        int work_area_right = work_area.right;
        std::cout << "Work area bottom: " << work_area_bottom << std::endl;
        std::cout << "Work area right: " << work_area_right << std::endl;

        // int taskbar_height = scaled_height - work_area_bottom;
        int taskbar_height = getTaskBarHeight();
        std::cout << "Taskbar height: " << taskbar_height << std::endl;

        int scaled_taskbar_height = taskbar_height * scaling_factor;
        std::cout << "Scaled taskbar height: " << scaled_taskbar_height << std::endl;

        appBarData.hWnd = hwndBottom;
        appBarData.uCallbackMessage = 888;
        SHAppBarMessage(ABM_NEW, &appBarData);
        appBarData.uEdge = ABE_BOTTOM;

        // Set the position of the bottom app bar
        appBarData.rc.left = 0;
        appBarData.rc.right = GetSystemMetrics(SM_CXSCREEN);
        appBarData.rc.bottom = screen_height;
        SHAppBarMessage(ABM_QUERYPOS, &appBarData);
        appBarData.rc.top = screen_height-(scaled_window_height + scaled_taskbar_height); // Assuming 100 is the height of the bottom app bar
        
        // int top_position_coord= work_area_bottom - window_height;
        int top_position_coord=(scaled_height-taskbar_height)-window_height;

        SHAppBarMessage(ABM_SETPOS, &appBarData);

        // Change the window position to match the app bar position
        // SetWindowPos(hwndBottom, // window
        // HWND_TOPMOST, // z-order
        // appBarData.rc.left, // x
        // top_position_coord, // y
        // appBarData.rc.right - appBarData.rc.left,  // width
        // window_height, // height
        // SWP_SHOWWINDOW);

        bottom_bar_x = appBarData.rc.left;
        bottom_bar_y = top_position_coord;
        bottom_bar_width = appBarData.rc.right - appBarData.rc.left;
        bottom_bar_height = window_height;
    }

    if (hwndTop) {
        //initialize DEVMODE structure
        DEVMODE dm = { 0 };
        dm.dmSize = sizeof(dm);
        EnumDisplaySettings(NULL, ENUM_CURRENT_SETTINGS, &dm);

        //get work area
        RECT work_area;
        SystemParametersInfo(SPI_GETWORKAREA, 0, &work_area, 0);

        
        int screen_height=dm.dmPelsHeight;
        int screen_width=dm.dmPelsWidth;
        std::cout << "Screen height: " << screen_height << std::endl;
        std::cout << "Screen width: " << screen_width << std::endl;


        int scaled_height = GetSystemMetrics(SM_CYSCREEN);
        int scaled_width = GetSystemMetrics(SM_CXSCREEN);
        std::cout << "Scaled height: " << scaled_height << std::endl;
        std::cout << "Scaled width: " << scaled_width << std::endl;


        float scaling_factor = (float) screen_height / (float) scaled_height;
        std::cout << "Scaling factor: " << scaling_factor << std::endl;


        int window_height=GetWindowHeight(hwndTop);
        std::cout << "Window height: " << window_height << std::endl;


        int scaled_window_height = window_height * scaling_factor;
        std::cout << "Scaled window height: " << scaled_window_height << std::endl;

        int work_area_bottom = work_area.bottom;
        int work_area_right = work_area.right;
        std::cout << "Work area bottom: " << work_area_bottom << std::endl;
        std::cout << "Work area right: " << work_area_right << std::endl;

        int taskbar_height = scaled_height - work_area_bottom;
        std::cout << "Taskbar height: " << taskbar_height << std::endl;

        int scaled_taskbar_height = taskbar_height * scaling_factor;
        std::cout << "Scaled taskbar height: " << scaled_taskbar_height << std::endl;

        appBarData.hWnd = hwndTop;
        appBarData.uCallbackMessage = 888;
        SHAppBarMessage(ABM_NEW, &appBarData);
        appBarData.uEdge = ABE_TOP;

        // Set the position of the bottom app bar
        appBarData.rc.left = 0;
        appBarData.rc.right = GetSystemMetrics(SM_CXSCREEN);
        appBarData.rc.top = 0;
        SHAppBarMessage(ABM_QUERYPOS, &appBarData);
        appBarData.rc.bottom = scaled_window_height; // Assuming 100 is the height of the bottom app bar

        SHAppBarMessage(ABM_SETPOS, &appBarData);

        // Change the window position to match the app bar position
        // SetWindowPos(hwndTop, // window
        // HWND_TOPMOST, // z-order
        // appBarData.rc.left, // x
        // appBarData.rc.top, // y
        // appBarData.rc.right - appBarData.rc.left,  // width
        // window_height, // height
        // SWP_SHOWWINDOW);

        top_bar_x = appBarData.rc.left;
        top_bar_y = appBarData.rc.top;
        top_bar_width = appBarData.rc.right - appBarData.rc.left;
        top_bar_height = window_height;
    }

    if (hwndBottom) {
        SetWindowPos(hwndBottom, // window
        HWND_TOPMOST, // z-order
        bottom_bar_x, // x
        bottom_bar_y, // y
        bottom_bar_width,  // width
        bottom_bar_height, // height
        SWP_SHOWWINDOW);
    }

    if (hwndTop) {
        SetWindowPos(hwndTop, // window
        HWND_TOPMOST, // z-order
        top_bar_x, // x
        top_bar_y, // y
        top_bar_width,  // width
        top_bar_height, // height
        SWP_SHOWWINDOW);
    }

}



int main(){
    std::wstring windowTitleBottom = L"TickerAlertBottom";
    std::wstring windowTitleTop = L"TickerAlertTop";


    HWND hwndTop = FindWindowW(NULL, windowTitleTop.c_str());
    HWND hwndBottom = FindWindowW(NULL, windowTitleBottom.c_str());

    
    // HWND hwndTop = FindWindowByTitle(windowTitleTop);
    // HWND hwndBottom = FindWindowByTitle(windowTitleBottom);

    // if (hwndBottom || hwndTop) {
    //     RegisterAppBar(hwndBottom, hwndTop);

    //     std::cout << "App bars registered successfully!" << std::endl;
    //     return 0;
    // }

    if (hwndBottom || hwndTop) {
        // Register the windows as app bars if found
        if (hwndBottom)
            RegisterAppBar(hwndBottom,hwndTop); // Assuming 50 is the height of the bottom window
        if (hwndTop)
            RegisterAppBar(hwndBottom,hwndTop); // Assuming 50 is the height of the top window
     

        std::cout << "App bars registered successfully!" << std::endl;
        return 0;
    }
    else{
        std::cerr << "No windows found!" << std::endl;
        return 1;
    }

    return 0;

}





// #include <windows.h>
// #include <shellapi.h>
// #include <string>
// #include <iostream>
 
// // Function to find the window by its title
// HWND FindWindowByTitle(const std::wstring& title) {
//     return FindWindowW(NULL, title.c_str());
// }
// void RegisterAppBar(HWND hwndBottom, HWND hwndTop) {
//     APPBARDATA appBarData = { 0 };
//     appBarData.cbSize = sizeof(APPBARDATA);

//     // Register the bottom app bar
//     if (hwndBottom) {
//         appBarData.hWnd = hwndBottom;
//         appBarData.uCallbackMessage = WM_USER + 1; // Custom callback message

//         // Set the position of the bottom app bar
//         appBarData.uEdge = ABE_BOTTOM;
//         appBarData.rc.left = 0;
//         appBarData.rc.right = GetSystemMetrics(SM_CXSCREEN);
//         appBarData.rc.bottom = GetSystemMetrics(SM_CYSCREEN);
//         appBarData.rc.top = appBarData.rc.bottom - 100; // Assuming 100 is the height of the bottom app bar

//         // Register and set the position of the bottom app bar
//         SHAppBarMessage(ABM_NEW, &appBarData);
//         SHAppBarMessage(ABM_SETAUTOHIDEBAR, &appBarData);
//         SHAppBarMessage(ABM_QUERYPOS, &appBarData);
//         SHAppBarMessage(ABM_SETPOS, &appBarData);

//         // Change the window position to match the app bar position
//         SetWindowPos(hwndBottom, HWND_TOPMOST, appBarData.rc.left, appBarData.rc.top, appBarData.rc.right - appBarData.rc.left, appBarData.rc.bottom - appBarData.rc.top, SWP_SHOWWINDOW);
//     }

//     // Register the top app bar
//     if (hwndTop) {
//         appBarData.hWnd = hwndTop;
//         appBarData.uCallbackMessage = WM_USER + 1; // Custom callback message

//         // Set the position of the top app bar
//         appBarData.uEdge = ABE_TOP;
//         appBarData.rc.left = 0;
//         appBarData.rc.right = GetSystemMetrics(SM_CXSCREEN);
//         appBarData.rc.top = 0;
//         appBarData.rc.bottom = 50; // Assuming 50 is the height of the top app bar

//         // Register and set the position of the top app bar
//         SHAppBarMessage(ABM_NEW, &appBarData);
//         SHAppBarMessage(ABM_SETAUTOHIDEBAR, &appBarData);
//         SHAppBarMessage(ABM_QUERYPOS, &appBarData);
//         SHAppBarMessage(ABM_SETPOS, &appBarData);

//         // Change the window position to match the app bar position
//         SetWindowPos(hwndTop, HWND_TOPMOST, appBarData.rc.left, appBarData.rc.top, appBarData.rc.right - appBarData.rc.left, appBarData.rc.bottom - appBarData.rc.top, SWP_SHOWWINDOW);
//     }
// }


// int main() {
//     // The titles of your Electron windows
//     std::wstring windowTitleBottom = L"TickerAlertBottom";
//     std::wstring windowTitleTop = L"TickerAlertTop";

//     // Find the windows
//     HWND hwndTop = FindWindowByTitle(windowTitleTop);
//     HWND hwndBottom = FindWindowByTitle(windowTitleBottom);

//     // Check if either window was found
//     if (hwndTop || hwndBottom) {
//         // Register the windows as app bars if found
//         if (hwndTop)
//             RegisterAppBar(hwndBottom,hwndTop); // Assuming 50 is the height of the top window
//         if (hwndBottom)
//             RegisterAppBar(hwndBottom,hwndTop); // Assuming 50 is the height of the bottom window

//         std::cout << "App bars registered successfully!" << std::endl;
//         return 0;
//     }

//     std::cerr << "No windows found!" << std::endl;
//     return 1;
// }

 








