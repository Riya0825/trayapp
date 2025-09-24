var config = Bridge.getConfig();

document.getElementById('login-form').addEventListener('submit', handleLogin);

function handleLogin(event) {
  event.preventDefault(); // Prevent the default form submission
  

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  if (username && password) {
    loginUser(username, password);
  }

}

async function loginUser(username, password) {
  try {
      console.log("Stored username",username)
      const loginResponse = await axios.post(
          `${config.server_url}manual_client/manual_login/`,
          {
              username: username,
              password: password,
              device_id: 4
          }
      );

      console.log("REsponse data",loginResponse.data)
          

      if (loginResponse.data.status===true) {
          // Redirect to manual_client_dashboard.html
          var token = loginResponse.data.token;
          Bridge.local_token_username(token,username);
          window.location.href = `manual_client_dashboard.html`;
      } else {
          alert('Login failed: ' + loginResponse.data.message);
      }
  } catch (error) {
      console.error('Error occurred during login:', error);
      alert(error.message);
  }
}