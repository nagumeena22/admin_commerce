document.addEventListener('DOMContentLoaded', function() {
    // DOM Elements
    const productsGrid = document.getElementById('productsGrid');
    const productForm = document.getElementById('productForm');
    const productList = document.getElementById('productList');
    const searchInput = document.getElementById('searchInput');
    const cancelBtn = document.getElementById('cancelBtn');
    const filterBtns = document.querySelectorAll('.filter-btn');
    
    // Base API URL
    const API_URL = 'http://localhost:3000/api/products';
    
    // Current state
    let currentFilter = 'all';
    let isEditing = false;
    let currentProductId = null;
    
    // Initialize the app
    init();
    
    function init() {
        loadProducts();
        loadProductsForManagement();
        setupEventListeners();
    }
    
    function setupEventListeners() {
        // Form submission
        productForm.addEventListener('submit', handleFormSubmit);
        
        // Cancel edit button
        cancelBtn.addEventListener('click', cancelEdit);
        
        // Search input
        searchInput.addEventListener('input', debounce(loadProductsForManagement, 300));
        
        // Filter buttons
        filterBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                filterBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentFilter = btn.dataset.category;
                loadProducts();
            });
        });
    }
    
    // Load products for the main product grid
    async function loadProducts() {
        try {
            const response = await fetch(API_URL);
            const products = await response.json();
            
            // Filter products based on current filter
            const filteredProducts = currentFilter === 'all' 
                ? products 
                : products.filter(p => p.category === currentFilter);
            
            renderProducts(filteredProducts);
        } catch (error) {
            console.error('Error loading products:', error);
            showAlert('Failed to load products', 'error');
        }
    }
    
    // Load products for the management section
    async function loadProductsForManagement(searchTerm = '') {
        try {
            let url = API_URL;
            if (searchTerm) {
                url += `?name=${encodeURIComponent(searchTerm)}`;
            }
            
            const response = await fetch(url);
            const products = await response.json();
            renderProductList(products);
        } catch (error) {
            console.error('Error loading products for management:', error);
            showAlert('Failed to load products', 'error');
        }
    }
    
    // Render products in the main grid
    function renderProducts(products) {
        productsGrid.innerHTML = '';
        
        if (products.length === 0) {
            productsGrid.innerHTML = '<p class="no-products">No products found</p>';
            return;
        }
        
        products.forEach(product => {
            const productCard = document.createElement('div');
            productCard.className = 'product-card';
            productCard.innerHTML = `
                <div class="product-image">
                    <img src="${product.imageUrl}" alt="${product.name}">
                </div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p>${product.description}</p>
                    <div class="product-price">
                        <span class="price">$${product.price.toFixed(2)}</span>
                        <button class="add-to-cart">Add to Cart</button>
                    </div>
                </div>
            `;
            productsGrid.appendChild(productCard);
        });
    }
    
    // Render products in the management list
    function renderProductList(products) {
        productList.innerHTML = '';
        
        if (products.length === 0) {
            productList.innerHTML = '<p class="no-products">No products found</p>';
            return;
        }
        
        products.forEach(product => {
            const productItem = document.createElement('div');
            productItem.className = 'management-product-item';
            productItem.innerHTML = `
                <div class="management-product-info">
                    <h4>${product.name}</h4>
                    <p>$${product.price.toFixed(2)} | ${product.category} | Stock: ${product.stock}</p>
                </div>
                <div class="management-product-actions">
                    <button class="edit-btn" data-id="${product._id}"><i class="fas fa-edit"></i></button>
                    <button class="delete-btn" data-id="${product._id}"><i class="fas fa-trash"></i></button>
                </div>
            `;
            productList.appendChild(productItem);
        });
        
        // Add event listeners to edit and delete buttons
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', () => editProduct(btn.dataset.id));
        });
        
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', () => deleteProduct(btn.dataset.id));
        });
    }
    
    // Handle form submission
    async function handleFormSubmit(e) {
        e.preventDefault();
        
        const productData = {
            name: document.getElementById('name').value,
            description: document.getElementById('description').value,
            price: parseFloat(document.getElementById('price').value),
            category: document.getElementById('category').value,
            imageUrl: document.getElementById('imageUrl').value,
            stock: parseInt(document.getElementById('stock').value)
        };
        
        try {
            let response;
            if (isEditing) {
                response = await fetch(`${API_URL}/${currentProductId}`, {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(productData)
                });
            } else {
                response = await fetch(API_URL, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(productData)
                });
            }
            
            const result = await response.json();
            
            if (response.ok) {
                showAlert(`Product ${isEditing ? 'updated' : 'added'} successfully!`, 'success');
                resetForm();
                loadProducts();
                loadProductsForManagement();
            } else {
                throw new Error(result.error || 'Something went wrong');
            }
        } catch (error) {
            console.error('Error submitting form:', error);
            showAlert(error.message, 'error');
        }
    }
    
    // Edit a product
    async function editProduct(id) {
        try {
            const response = await fetch(`${API_URL}/${id}`);
            const product = await response.json();
            
            if (response.ok) {
                // Fill the form with product data
                document.getElementById('productId').value = product._id;
                document.getElementById('name').value = product.name;
                document.getElementById('description').value = product.description;
                document.getElementById('price').value = product.price;
                document.getElementById('category').value = product.category;
                document.getElementById('imageUrl').value = product.imageUrl;
                document.getElementById('stock').value = product.stock;
                
                // Update UI for editing
                document.getElementById('formTitle').textContent = 'Edit Product';
                cancelBtn.style.display = 'inline-block';
                isEditing = true;
                currentProductId = id;
                
                // Scroll to form
                document.querySelector('.form-container').scrollIntoView({ behavior: 'smooth' });
            } else {
                throw new Error(product.error || 'Failed to fetch product');
            }
        } catch (error) {
            console.error('Error editing product:', error);
            showAlert(error.message, 'error');
        }
    }
    
    // Delete a product
    async function deleteProduct(id) {
        if (!confirm('Are you sure you want to delete this product?')) return;
        
        try {
            const response = await fetch(`${API_URL}/${id}`, {
                method: 'DELETE'
            });
            
            const result = await response.json();
            
            if (response.ok) {
                showAlert('Product deleted successfully!', 'success');
                loadProducts();
                loadProductsForManagement();
                
                // If we're editing the deleted product, reset the form
                if (isEditing && currentProductId === id) {
                    resetForm();
                }
            } else {
                throw new Error(result.error || 'Something went wrong');
            }
        } catch (error) {
            console.error('Error deleting product:', error);
            showAlert(error.message, 'error');
        }
    }
    
    // Cancel edit mode
    function cancelEdit() {
        resetForm();
    }
    
    // Reset the form
    function resetForm() {
        productForm.reset();
        document.getElementById('productId').value = '';
        document.getElementById('formTitle').textContent = 'Add New Product';
        cancelBtn.style.display = 'none';
        isEditing = false;
        currentProductId = null;
    }
    
    // Show alert message
    function showAlert(message, type) {
        // In a real app, you might want to implement a proper notification system
        alert(`${type.toUpperCase()}: ${message}`);
    }
    
    // Debounce function for search input
    function debounce(func, wait) {
        let timeout;
        return function(...args) {
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(this, args), wait);
        };
    }
});
document.addEventListener("DOMContentLoaded", () => {
    const loginBtn = document.getElementById("login-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const authModal = document.getElementById("auth-modal");
    const closeModal = document.querySelector(".close-modal");
    const tabButtons = document.querySelectorAll(".tab-btn");
    const authForms = document.querySelectorAll(".auth-form");
    const notification = document.getElementById("notification");

    // Open modal
    loginBtn.addEventListener("click", () => {
        authModal.style.display = "flex";
    });

    // Close modal
    closeModal.addEventListener("click", () => {
        authModal.style.display = "none";
    });

    // Switch between tabs
    tabButtons.forEach(button => {
        button.addEventListener("click", () => {
            tabButtons.forEach(btn => btn.classList.remove("active"));
            button.classList.add("active");

            authForms.forEach(form => form.classList.remove("active"));
            document.getElementById(button.dataset.tab + "-form").classList.add("active");
        });
    });

    // Login form
    document.getElementById("login-form").addEventListener("submit", (e) => {
        e.preventDefault();
        authModal.style.display = "none";
        loginBtn.style.display = "none";
        logoutBtn.style.display = "inline-block";
        document.getElementById("profile-link").style.display = "inline-block";
        document.getElementById("footer-profile-link").style.display = "inline-block";
        showNotification("Signed in successfully!");
    });

    // Signup form
    document.getElementById("signup-form").addEventListener("submit", (e) => {
        e.preventDefault();
        authModal.style.display = "none";
        loginBtn.style.display = "none";
        logoutBtn.style.display = "inline-block";
        document.getElementById("profile-link").style.display = "inline-block";
        document.getElementById("footer-profile-link").style.display = "inline-block";
        showNotification("Account created & signed in successfully!");
    });

    // Logout
    logoutBtn.addEventListener("click", () => {
        loginBtn.style.display = "inline-block";
        logoutBtn.style.display = "none";
        document.getElementById("profile-link").style.display = "none";
        document.getElementById("footer-profile-link").style.display = "none";
        showNotification("Logged out successfully.");
    });

    // Show notification
    function showNotification(message) {
        notification.textContent = message;
        notification.style.display = "block";
        setTimeout(() => {
            notification.style.display = "none";
        }, 3000);
    }
});
// Authentication modal logic
document.addEventListener("DOMContentLoaded", function () {
    const loginBtn = document.getElementById("login-btn");
    const logoutBtn = document.getElementById("logout-btn");
    const authModal = document.getElementById("auth-modal");
    const closeModal = document.querySelector(".close-modal");
    const tabButtons = document.querySelectorAll(".tab-btn");
    const profileLink = document.getElementById("profile-link");
    const footerProfileLink = document.getElementById("footer-profile-link");
    const profileSection = document.getElementById("profile");

    let isLoggedIn = false;

    // Show modal on login
    loginBtn.addEventListener("click", () => {
        authModal.style.display = "block";
    });

    // Close modal
    closeModal.addEventListener("click", () => {
        authModal.style.display = "none";
    });

    // Switch tabs between Login and Sign Up
    tabButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            tabButtons.forEach((b) => b.classList.remove("active"));
            btn.classList.add("active");
        });
    });

    // Dummy Sign In / Sign Up logic
    authModal.innerHTML += `
        <div class="form-container">
            <form id="authForm">
                <div class="form-group">
                    <label>Email</label>
                    <input type="email" id="authEmail" required>
                </div>
                <div class="form-group">
                    <label>Password</label>
                    <input type="password" id="authPassword" required>
                </div>
                <button type="submit" class="submit-btn">Continue</button>
            </form>
        </div>
        <div id="auth-notification" class="notification" style="display:none;"></div>
    `;

    const authForm = document.getElementById("authForm");

    authForm.addEventListener("submit", function (e) {
        e.preventDefault();

        const email = document.getElementById("authEmail").value;
        const password = document.getElementById("authPassword").value;

        if (email && password) {
            isLoggedIn = true;

            showNotification("Signed in successfully!", "green");
            authModal.style.display = "none";

            // Show Profile + Logout, hide Login
            loginBtn.style.display = "none";
            logoutBtn.style.display = "inline-block";
            profileLink.style.display = "inline-block";
            footerProfileLink.style.display = "inline-block";
        } else {
            showNotification("Please fill in both fields!", "red");
        }
    });

    // Logout logic
    logoutBtn.addEventListener("click", () => {
        isLoggedIn = false;
        loginBtn.style.display = "inline-block";
        logoutBtn.style.display = "none";
        profileLink.style.display = "none";
        footerProfileLink.style.display = "none";
        profileSection.style.display = "none";
        showNotification("Logged out successfully!", "orange");
    });

    function showNotification(message, color) {
        const notif = document.getElementById("auth-notification");
        notif.innerText = message;
        notif.style.display = "block";
        notif.style.backgroundColor = color;
        notif.style.color = "#fff";
        notif.style.padding = "10px";
        notif.style.marginTop = "10px";
        notif.style.textAlign = "center";

        setTimeout(() => {
            notif.style.display = "none";
        }, 3000);
    }
});
