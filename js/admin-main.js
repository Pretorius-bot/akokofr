// Send the login token with every admin request
const plainFetch = window.fetch.bind(window);
window.fetch = (url, options = {}) => {
    const token = sessionStorage.getItem('token');
    if (token && String(url).startsWith('/admin/')) {
        options = { ...options, headers: { ...options.headers, Authorization: `Bearer ${token}` } };
    }
    return plainFetch(url, options);
};

// Admin main functionality
function initLogout() {
    const logoutButton = document.getElementById('logoutButton');
    if (logoutButton) {
        logoutButton.addEventListener('click', async () => {
            try {
                const response = await fetch('/admin/logout', {
                    method: 'POST'
                });
                if (response.ok) {
                    window.location.href = '/admin/login';
                }
            } catch (error) {
                console.error('Error logging out:', error);
            }
        });
    }
} 