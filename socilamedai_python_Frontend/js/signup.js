document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (token) {
    // User is already logged in, redirect to home page
    window.location.href = "home.html";
  }
});


$(document).ready(function () {
  const nameRegex = /^[A-Za-z\s]{2,30}$/; // Allow letters and spaces, 2-30 characters
  const usernameRegex = /^[A-Za-z0-9]{2,}$/; // Username: letters and numbers only, no spaces
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordMinLength = 6;

  function validateField(id, regex, minLen = 0) {
    const input = $(`#${id}`);
    const value = input.val().trim();

    if ((regex && !regex.test(value)) || (minLen && value.length < minLen)) {
      input.addClass('is-invalid').removeClass('is-valid');
      return false;
    } else {
      input.removeClass('is-invalid').addClass('is-valid');
      return true;
    }
  }

  $('#signupForm input').on('blur', function () {
    const id = $(this).attr('id');
    switch (id) {
      case 'name':
        validateField(id, nameRegex);
        break;
      case 'username':
        validateField(id, usernameRegex);
        break;
      case 'email':
        validateField(id, emailRegex);
        break;
      case 'newPassword':
        validateField(id, null, passwordMinLength);
        break;
    }
  });

  $('#signupForm').on('submit', function (e) {
    e.preventDefault();

    let isValid = true;
    isValid &= validateField('name', nameRegex);
    isValid &= validateField('username', usernameRegex);
    isValid &= validateField('email', emailRegex);
    isValid &= validateField('newPassword', null, passwordMinLength);

    $('#btnText').text("Signing Up...");
    $('#btnSpinner').removeClass('d-none');
    $('#signupBtn').prop('disabled', true);

    if (isValid) {
      const userData = {
        name: $('#name').val().trim(),
        username: $('#username').val().trim(),
        email: $('#email').val().trim(),
        password: $('#newPassword').val().trim()
      };

      fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(userData)
      })
        .then(response => {
          $('#btnText').text("Sign Up");
          $('#btnSpinner').addClass('d-none');
          $('#signupBtn').prop('disabled', false);

          if (response.ok) {
            showToast("signupToast"); // ✅ success
            setTimeout(() => {
              window.location.href = "login.html";
            }, 2000);
          } else {
            showToast("signupFailToast");
          }
        })
        .catch(error => {
          console.error('Error:', error);
          showToast("signupFailToast");
          $('#btnText').text("Sign Up");
          $('#btnSpinner').addClass('d-none');
          $('#signupBtn').prop('disabled', false);
        });
    } else {
      $('#btnText').text("Sign Up");
      $('#btnSpinner').addClass('d-none');
      $('#signupBtn').prop('disabled', false);
      showToast("signupFailToast");
    }
  });

  $('#togglePassword').on('click', function () {
    const passwordInput = $('#newPassword');
    const type = passwordInput.attr('type') === 'password' ? 'text' : 'password';
    passwordInput.attr('type', type);
    $(this).toggleClass('bi-eye bi-eye-slash');
  });

  function showToast(toastId) {
    const toastEl = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastEl);
    toast.show();
  }
});
