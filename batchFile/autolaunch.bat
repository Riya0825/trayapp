@echo off
REM Define variables
set TASK_NAME="Qcomm-Task-To"
set APP_PATH="C:\Program Files\Qcomm\Qcomm.exe"
@REM set XML_FILE="C:\Program Files\Qcomm\resources\app.asar.unpacked\task.xml"
set MODIFIED_XML="C:\Program Files\Qcomm\modified.xml"

REM Get the current username
for /F "tokens=*" %%A in ('whoami') do set "USERNAME=%%A"

REM Construct the new XML content with the current username
(
echo ^<?xml version="1.0" encoding="UTF-16"?^>
echo ^<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task"^>
echo   ^<RegistrationInfo^>
echo     ^<Date^>2024-05-26T20:39:45^</Date^>
echo     ^<Author^>%USERNAME%^</Author^>
echo     ^<URI^>\%TASK_NAME%^</URI^>
echo   ^</RegistrationInfo^>
echo   ^<Principals^>
echo     ^<Principal^>
echo       ^<UserId^>%USERNAME%^</UserId^>
echo       ^<LogonType^>InteractiveToken^</LogonType^>
echo       ^<RunLevel^>HighestAvailable^</RunLevel^>
echo     ^</Principal^>
echo   ^</Principals^>
echo   ^<Settings^>
echo     ^<DisallowStartIfOnBatteries^>false^</DisallowStartIfOnBatteries^>
echo     ^<StopIfGoingOnBatteries^>false^</StopIfGoingOnBatteries^>
echo     ^<MultipleInstancesPolicy^>IgnoreNew^</MultipleInstancesPolicy^>
echo     ^<IdleSettings^>
echo       ^<Duration^>PT10M^</Duration^>
echo       ^<WaitTimeout^>PT1H^</WaitTimeout^>
echo       ^<StopOnIdleEnd^>true^</StopOnIdleEnd^>
echo       ^<RestartOnIdle^>false^</RestartOnIdle^>
echo     ^</IdleSettings^>
echo   ^</Settings^>
echo   ^<Triggers^>
echo     ^<TimeTrigger^>
echo       ^<StartBoundary^>2024-05-26T00:00:00^</StartBoundary^>
echo       ^<Repetition^>
echo         ^<Interval^>PT1M^</Interval^>
echo       ^</Repetition^>
echo     ^</TimeTrigger^>
echo   ^</Triggers^>
echo   ^<Actions Context="Author"^>
echo     ^<Exec^>
echo       ^<Command^>%APP_PATH%^</Command^>
echo     ^</Exec^>
echo   ^</Actions^>
echo ^</Task^>
) > %MODIFIED_XML%

REM Create the scheduled task using the modified XML content
schtasks /create /tn %TASK_NAME% /xml %MODIFIED_XML% /f

REM Run the scheduled task
schtasks /run /tn %TASK_NAME%

REM Clean up: Delete modified.xml
del %MODIFIED_XML%
