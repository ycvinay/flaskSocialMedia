$('#emailForm').on('submit', function (e) {
    e.preventDefault();
    const email = $('#resetEmail').val().trim();
  
    if (!email || !/^[^@]+@[^@]+\.[^@]+$/.test(email)) {
      $('#resetEmail').addClass('is-invalid');
      return;
    } else {
      $('#resetEmail').removeClass('is-invalid');
    }
  
    $('#btnText').text('Processing...');
    $('#btnSpinner').removeClass('d-none');
  
    setTimeout(() => {
      window.location.href = "reset-password.html";
    }, 1500);
  });
  