// electronStoreToken()
var config = Bridge.getConfig();
var sysuser = Bridge.system_username();
var syshost = Bridge.system_hostname();
console.log("System Hostname=========================================:", sysuser);
console.log("Config:", config.logon_name);
console.log("System Username=========================================:", sysuser);
// var usertoken = Bridge.local_token_username();
// console.log("Token:", usertoken);

document.addEventListener("DOMContentLoaded", function () {
  document.querySelector(".tab-link").click();

  // Use configured logon_name instead of system username
  document.getElementById("username").value = config.logon_name || 'alex';
  document.getElementById("machineName").value = syshost;
  document.getElementById("serverUrl").value =  config.server_url;
  console.log("Config:", config.logon_name);

  var tabLinks = document.querySelectorAll(".tab-link");

  tabLinks.forEach(function (link) {
    link.addEventListener("click", function (e) {
      e.preventDefault();
      var targetId = this.getAttribute("href").slice(1);
      var targetSection = document.getElementById(targetId);
      var allSections = document.querySelectorAll(".tab-body");

      tabLinks.forEach(function (tab) {
        tab.classList.remove("active");
      });
      allSections.forEach(function (section) {
        section.classList.remove("active-content");
      });

      this.classList.add("active");
      targetSection.classList.add("active-content");
    });
  });
});

document.getElementById("closeButton").addEventListener("click", function () {
  window.close();
});

function openTab(evt, tabName) {
  activeTab = tabName; // Update the active tab
  var i, tabcontent, tablinks;
  tabcontent = document.getElementsByClassName("tabcontent");
  for (i = 0; i < tabcontent.length; i++) {
      tabcontent[i].style.display = "none";
  }
  tablinks = document.getElementsByClassName("tablinks");
  for (i = 0; i < tablinks.length; i++) {
      tablinks[i].className = tablinks[i].className.replace(" active", "");
  }
  document.getElementById(tabName).style.display = "block";
  evt.currentTarget.className += " active";
}
let currentPageNumber = 1;
let activeTab = 'All';
function openCity(evt, cityName) {
  var i, tabcontent, tablinks;
  tabcontent = document.getElementsByClassName("tabcontent");
  for (i = 0; i < tabcontent.length; i++) {
    tabcontent[i].style.display = "none";
  }
  tablinks = document.getElementsByClassName("tablinks");
  for (i = 0; i < tablinks.length; i++) {
    tablinks[i].className = tablinks[i].className.replace(" active", "");
  }
  document.getElementById(cityName).style.display = "block";
  evt.currentTarget.className += " active";
}
var modal = document.getElementById("myModal");
var btn = document.getElementById("settings-modal");
var span = document.getElementsByClassName("close")[0];
btn.onclick = function () {
  modal.style.display = "block";
};
span.onclick = function () {
  modal.style.display = "none";
};
window.onclick = function (event) {
  if (event.target == modal) {
    modal.style.display = "none";
  }
};
var menuIcon = document.querySelector(".menu-icon");
menuIcon.addEventListener("click", function () {
  var dropdownMenu = document.querySelector(".menu-nav");
  dropdownMenu.classList.toggle("show");
});
function myFunction() {
  document.getElementById("myDropdown").classList.toggle("show");
}

window.onclick = function (event) {
  if (!event.target.matches(".dropbtn")) {
    var dropdowns = document.getElementsByClassName("dropdown-content");
    var i;
    for (i = 0; i < dropdowns.length; i++) {
      var openDropdown = dropdowns[i];
      if (openDropdown.classList.contains("show")) {
        openDropdown.classList.remove("show");
      }
    }
  }
};
function openModal() {
  var modal = document.getElementById("alertModal");
  modal.style.display = "block";
}

function closeModal() {
  var modal = document.getElementById("alertModal");
  modal.style.display = "none";
}

function deleteLockscreenRegistry() {
  Bridge.registry_reset();
}
function logoutUser() {
  Bridge.logout();
   location.href = "index.html";

}

async function submit_settings_form(event) {
  event.preventDefault();

  var alertSoundCheckbox =
    document.getElementById("alertSoundCheckbox").checked;
  var obstructiveModeCheckbox = document.getElementById(
    "obstructiveModeCheckbox"
  ).checked;
  var alertId = 123;
  try {
     const agent = new https.Agent({
            rejectUnauthorized: false,  // Disable SSL certificate validation
          });
    const response = await axios.post(`${config.server_url}alert_displayed/`, {
      alert_id: parseInt(alertId),
      // logonName: config.logon_name,
      logonName: sysuser,
      computerName: syshost,
      playSound: alertSoundCheckbox,
      unobstructiveMode: obstructiveModeCheckbox,
    },
    { httpsAgent: agent }  // Pass the custom httpsAgent here
  );
    console.log(response);
  } catch (error) {
    console.error("Error:", error);
  }
}


// async function handlePagination(event, isImportant, alert_id) {
//   try {
//       await openCity(event, activeTab, isImportant, alert_id);
//   } catch (error) {
//       console.error("Error:", error);
//   }
// }


async function retrive_alert(alert_id) 
{
  // Import the specific functions
  const response = await axios.get(
    `${config.apiBaseUrl}/client_history/${alert_id}/?logonName=${sysuser}`
    // `${config.apiBaseUrl}/client_history/${alert_id}/?logonName=${config.logon_name}`
  );
  const fullResponse = response.data;
  console.log("FullResponse", fullResponse);
  const alert_details = fullResponse.data.alert_details;
  Bridge.bridge_retrive_alert(alert_id);
}

async function openCity(event, type, isImportant, alert_id) {
  event.preventDefault();

  try {
      const tabLinks = document.getElementsByClassName("tablinks");
      for (const tabLink of tabLinks) {
          tabLink.classList.remove("active");
      }

      const tabLinks1 = document.getElementsByClassName("tablinks1");
      for (const tabLink1 of tabLinks1) {
          tabLink1.classList.remove("active");
      }

      try {
          event.currentTarget.classList.add("active");
      } catch (err) {
          console.log("Exception");
      }
      let alertType = "";
      switch (type) {
          case "All":
              alertType = "All";
              break;
          case "Alert Box":
              alertType = "PopupAlert";
              break;
          case "Alert Bar":
              alertType = "TickerAlert";
              break;
          case "Video Alerts":
              alertType = "VideoAlert";
              break;
          default:
              alertType = "All";
      }

      const Important = isImportant ? true : false;

      const response = await axios.get(
        `${config.apiBaseUrl}/client_history/?logonName=${sysuser}&type=${alertType}&important=${Important}&page=${currentPageNumber}`
          // `${config.apiBaseUrl}/client_history/?logonName=${config.logon_name}&type=${alertType}&important=${Important}&page=${currentPageNumber}`
      );

      console.log("API Response:", response.data);

      if (response.data) {
          const alertContainer = document.getElementById("alert-container");
          alertContainer.innerHTML = "";
          console.log(alertContainer.innerHTML);

          response.data.data.forEach((alertItem) => {
              console.log("foreach", alertItem);
              const { alert_id, alert_name, body_text, time, alert_type } = alertItem;

              let iconSource = "";

              switch (alert_type) {
                  case "PopupAlert":
                      iconSource = "../../assets/img/alert (1).png";
                      break;
                  case "TickerAlert":
                      iconSource = "../../assets/img/ticker (1).png";
                      break;
                  case "VideoAlert":
                      iconSource = "../../assets/img/icons8-video-24.png";
                      break;
                  default:
                      iconSource = "../../assets/img/alert (1).png";
              }
              const newItem = document.createElement("div");
              newItem.classList.add("alert-item");
              newItem.addEventListener("click", (event) => {
                  if (event.target === newImg2 || event.target === dropdownMenu) {
                      event.preventDefault();
                      return;
                  }

                  retrive_alert(alert_id);
              });

              const newBox = document.createElement("div");
              newBox.classList.add("alert-box");
              newItem.appendChild(newBox);

              const newIcon1 = document.createElement("img");
              newIcon1.src = iconSource;
              newIcon1.classList.add("alert-icon");
              newBox.appendChild(newIcon1);

              const newDetails = document.createElement("div");
              newDetails.classList.add("alert-details");
              newItem.appendChild(newDetails);

              const newHeading = document.createElement("h4");
              const headingWords = alert_name.split(" ").slice(0, 8).join(" ");
              newHeading.textContent = headingWords;
              newDetails.appendChild(newHeading);

              const newParagraph = document.createElement("p");
              const paragraphWords = body_text.split(" ").slice(0, 8).join(" ");
              newParagraph.textContent = paragraphWords;
              newDetails.appendChild(newParagraph);

              const newText = document.createElement("span");
              newText.textContent = time;
              newText.classList.add("text");
              newItem.appendChild(newText);

              const newIcon2 = document.createElement("div");
              newIcon2.classList.add("icon");
              newItem.appendChild(newIcon2);

              if (alertItem.important === true) {
                  const newImg1 = document.createElement("img");
                  newImg1.src = "../../assets/img/icons8-star-15.png";
                  newImg1.classList.add("star-icon");
                  newIcon2.appendChild(newImg1);
              } else {
                  const newImg1 = document.createElement("img");
                  newImg1.src = "../../assets/img/icons8-star-15 (1).png";
                  newImg1.classList.add("star-icon");
                  newIcon2.appendChild(newImg1);
              }

              const newImg2 = document.createElement("img");
              newImg2.src = "../../assets/img/icons8-ellipsis-15.png";
              newImg2.style.marginLeft = "10px";
              newIcon2.appendChild(newImg2);

              const dropdownMenu = document.createElement("div");
              dropdownMenu.classList.add("dropdown-menu");
              dropdownMenu.style.display = "none";
              newIcon2.appendChild(dropdownMenu);
              const dropdownItem1 = document.createElement("div");
              let dropdownItem1Text = "Mark as Important"; // Default text
              if (alertItem.important === true) {
                  dropdownItem1Text = "Mark as Unimportant"; // Change text if important is true
              }
              dropdownItem1.textContent = dropdownItem1Text; // Update dropdownItem1 text
              dropdownItem1.classList.add("dropdown-item");
              dropdownMenu.appendChild(dropdownItem1);

              // const dropdownItem2 = document.createElement("div");
              // dropdownItem2.textContent = "Delete";
              // dropdownItem2.classList.add("dropdown-item");
              // dropdownMenu.appendChild(dropdownItem2);

              newImg2.addEventListener("click", () => {
                  const currentDisplay = dropdownMenu.style.display;
                  dropdownMenu.style.display =
                      currentDisplay === "block" ? "none" : "block";
              });
              dropdownMenu.addEventListener("click", (event) => {
                  event.stopPropagation(); // Stop the event from propagating further
              });
              dropdownItem2.addEventListener("click", async () => {
                  try {
                      const deleteResponse = await axios.delete(
                          // `${config.apiBaseUrl}/client_history/${alert_id}/?logonName=${config.logon_name}`,
                          `${config.apiBaseUrl}/client_history/${alert_id}/?logonName=${sysuser}`,
                          {
                              data: {
                                  // logonName: config.logon_name,
                                  logonName: sysuser,
                              },
                          }
                      );
                      console.log("Delete API Response:", deleteResponse.data);
                      newItem.remove();
                  } catch (error) {
                      console.error("Error deleting item:", error);
                  }
              });

              let isStarClicked = false;
              dropdownItem1.addEventListener("click", async (event) => {
                  event.preventDefault();
                  try {
                    const agent = new https.Agent({
                      rejectUnauthorized: false,  // Disable SSL certificate validation
                    });

                      const toggleResponse = await axios.post(
                          `${config.apiBaseUrl}/client_history/toggle_important/`,
                          {
                              // logonName: config.logon_name,
                              logonName: sysuser,
                              alert_id: alert_id,
                          },
                          { httpsAgent: agent }  // Pass the custom httpsAgent here

                      );

                      dropdownItem1Response = await axios.get(
                        `${config.apiBaseUrl}/client_history/?logonName=${sysuser}&type=${alertType}&important=${Important}`

                          // `${config.apiBaseUrl}/client_history/?logonName=${config.logon_name}&type=${alertType}&important=${Important}`
                      );

                      await openCity(event, type, isImportant);
                      console.log("Toggle API Response:", toggleResponse.data);
                  } catch (error) {
                      console.error("Error toggling important status:", error);
                  }
              });

              alertContainer.appendChild(newItem);
          });
          const paginationContainer = document.getElementById("pagination-container");
          paginationContainer.innerHTML = ""; 
          
          const pageCount = response.data.page_count;
          
          const pagesToShow = 3;
          let startPage = Math.max(currentPageNumber - Math.floor(pagesToShow / 2), 1);
          let endPage = Math.min(startPage + pagesToShow - 1, pageCount);
          
          if (startPage === 1) {
              endPage = Math.min(pagesToShow, pageCount);
          } else if (endPage === pageCount) {
              startPage = Math.max(1, pageCount - pagesToShow + 1);
          }
          if (currentPageNumber > 1) {
              const prevButton = document.createElement("button");
              prevButton.textContent = "Previous";
              prevButton.addEventListener("click", async () => {
                  currentPageNumber--; 
                  await handlePagination(event, type, isImportant, alert_id);
              });
              paginationContainer.appendChild(prevButton);
          }
          
          for (let i = startPage; i <= endPage; i++) {
              const pageButton = document.createElement("button");
              pageButton.textContent = i;
              pageButton.classList.add('page-item'); // Add page-item class
              if (i === currentPageNumber) { // Add active class if current page
                  pageButton.classList.add('active');
              }
              pageButton.addEventListener("click", async () => {
                  currentPageNumber = i;
                  await handlePagination(event, type, isImportant, alert_id);
                  
                  // Remove active class from other buttons
                  document.querySelectorAll('.page-item').forEach(btn => {
                      btn.classList.remove('active');
                  });
                  // Add active class to the clicked button
                  pageButton.classList.add('active');
              });
              paginationContainer.appendChild(pageButton);
          }
          
          if (endPage < pageCount) {
              const ellipsis = document.createElement("span");
              ellipsis.textContent = "...";
              paginationContainer.appendChild(ellipsis);
          
              // End Page
              const endPageButton = document.createElement("button");
              endPageButton.textContent = pageCount;
              endPageButton.classList.add('page-item'); 
              if (pageCount === currentPageNumber) { 
                  endPageButton.classList.add('active');
              }
              endPageButton.addEventListener("click", async () => {
                  currentPageNumber = pageCount;
                  await handlePagination(event, type, isImportant, alert_id);
              });
              paginationContainer.appendChild(endPageButton);
          }
          
          if (currentPageNumber < pageCount) {
              const nextButton = document.createElement("button");
              nextButton.textContent = "Next";
              nextButton.addEventListener("click", async () => {
                  currentPageNumber++;
                  await handlePagination(event, type, isImportant, alert_id);
              });
              paginationContainer.appendChild(nextButton);
          }
          
         
      } else {
          console.error("No data found in API response.");
      }
  } catch (error) {
      console.error("Error:", error);
  }
}

async function handlePagination(event, type, isImportant, alert_id) {
  try {
      await openCity(event, type, isImportant, alert_id);
  } catch (error) {
      console.error("Error:", error);
  }
}
async function fetchAlertCount() {
  try {
    const response = await axios.get(
      `${config.server_url}statistic_dashboard/`,
      {
        params: {
          logonName: sysuser,
          // logonName: config.logon_name,
        },
      }
    );
    console.log("API Response:", response.data);
    if (response.data.status) {
      const counts = response.data.alert_counts;
      console.log("test", counts);

      var ctx1 = document.getElementById("chart1");
      if (ctx1) {
        var chart1 = new Chart(ctx1.getContext("2d"), {
          type: "bar",
          height: 200,
          data: {
            labels: [
              "Alert Bar",
              "Alert Box",
              "Opinion Alert",
              "Feedback Alert",
              "Video Alerts",
            ],
            datasets: [
              {
                label: "Statistics",
                data: [
                  counts.alert_bar_count,
                  counts.alert_box_count,
                  counts.opinion_alert_count,
                  counts.feedback_alert_count,
                  counts.video_alert_count,
                ],
                backgroundColor: [
                  "#ED9455",
                  "#55B8C5",
                  "rgb(162, 126, 168)",
                  "#BACD92",
                  "#4D869C",
                ],
                borderColor: [
                  "#ED9455",
                  "#55B8C5",
                  "rgb(162, 126, 168)",
                  "#BACD92",
                  "#4D869C",
                ],
                borderWidth: 1,
              },
            ],
          },
          options: {
            scales: {
              yAxes: [
                {
                  ticks: {
                    beginAtZero: true,
                  },
                },
              ],
            },
          },
        });
      }
      var ctx2 = document.getElementById("chart2");
      if (ctx2) {
        var chart2 = new Chart(ctx2.getContext("2d"), {
          type: "pie",
          height: 170,
          data: {
            labels: ["Important", "Likes"],
            datasets: [
              {
                label: "Status",
                data: [counts.important, counts.liked_count],
                backgroundColor: ["rgb(162, 126, 168)", "#55B8C5"],
                borderColor: ["rgb(162, 126, 168)", "#55B8C5"],
                borderWidth: 1,
              },
            ],
          },
        });
      }
      document.getElementById("alert_box_count").textContent =
        counts.alert_box_count;
      document.getElementById("alert_bar_count").textContent =
        counts.alert_bar_count;
      document.getElementById("opinion_alert_count").textContent =
        counts.opinion_alert_count;
      document.getElementById("feedback_alert_count").textContent =
        counts.feedback_alert_count;
      document.getElementById("video_alert_count").textContent =
        counts.video_alert_count;
      document.getElementById("liked_count").textContent = counts.liked_count;
      document.getElementById("important").textContent = counts.important;
    } else {
      console.error("No data found in API response.");
    }
  } catch (error) {
    console.error("Error:", error);
  }
}

document.addEventListener("DOMContentLoaded", function () {
  fetchAlertCount();
});

// document.addEventListener('DOMContentLoaded', (event) => {
//   // Check if credentials are stored in localStorage
//   const storedUsername = localStorage.getItem('manualusername');
//   const storedPassword = localStorage.getItem('manualpassword');

//   if (storedUsername && storedPassword) {
//       // If stored credentials are found, attempt to log in
//       loginUser(storedUsername, storedPassword);
//   }
// });

document.getElementById('login-form').addEventListener('submit', handleLogin);

// function handleLogin(event) {
//   event.preventDefault(); // Prevent the default form submission
  

//   const username = document.getElementById('username').value;
//   const password = document.getElementById('password').value;
//   if (username && password) {
//     loginUser(username, password);
//   }

// }

// // async function electronStoreToken() {
// //   var token = localStorage.getItem('token');
// //   Bridge.local_storage_token(token)
// // }

// // var token = localStorage.getItem('token');
// // Bridge.local_storage_token(token)

// async function loginUser(username, password) {
//   try {
//       console.log("Stored username",username)
//       const loginResponse = await axios.post(
//           `${config.server_url}manual_client/manual_login/`,
//           {
//               username: username,
//               password: password,
//               device_id: 4
//           }
//       );

//       console.log("REsponse data",loginResponse.data)
      
//       // Bridge.manual_client_token(token,username);
//       // Bridge.local_storage_token(token,username);
      

//       if (loginResponse.data.status===true) {
//           // Redirect to manual_client_dashboard.html
//           var token = loginResponse.data.token;
//           Bridge.local_token_username(token,username);
//           window.location.href = `manual_client_dashboard.html`;
//       } else {
//           alert('Login failed: ' + loginResponse.data.message);
//       }
//   } catch (error) {
//       console.error('Error occurred during login:', error);
//       alert(error.message);
//   }
// }
