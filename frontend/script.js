// ==========================================
// SHOP EASE - FULL STACK E-COMMERCE WEBSITE
// ==========================================

const API_BASE_URL = "https://shopease-odsg.onrender.com/api";


// ==========================================
// 1. USER AUTHENTICATION & PAGE PROTECTION
// ==========================================

let currentUser = null;

try {
    currentUser = JSON.parse(
        sessionStorage.getItem("loggedInUser") || "null"
    );
} catch (error) {
    currentUser = null;
}

const currentPage = window.location.pathname;
const pageName = currentPage.split("/").pop();

const protectedPages = [
    "",
    "index.html",
    "cart.html",
    "checkout.html",
    "order-success.html",
    "my-orders.html",
    "product-details.html"
];

if (!currentUser && protectedPages.includes(pageName)) {
    window.location.replace("login.html");
}


// ==========================================
// 2. CART VARIABLES
// ==========================================

let cartItems = [];

const cartDisplay = document.getElementById("cart-count");
const cartItemsContainer = document.getElementById("cart-items");
const cartTotal = document.getElementById("cart-total");
const cartTotalCopy = document.getElementById("cart-total-copy");

const productIdMap = {
    "Stylish Shoes": 1,
    "Fashion Bag": 2,
    "Classic Watch": 3
};


// ==========================================
// 3. AUTHENTICATION HEADERS
// ==========================================

function getAuthHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + localStorage.getItem("accessToken")
    };
}


// ==========================================
// 4. HTML SAFE TEXT
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(character) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}


// ==========================================
// 5. FORMAT DATE
// ==========================================

function formatDate(dateValue) {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (isNaN(date.getTime())) {
        return "Date unavailable";
    }

    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}


// ==========================================
// 6. LOAD CART FROM DJANGO BACKEND
// ==========================================

async function loadCart() {
    if (!localStorage.getItem("accessToken")) return;

    try {
        const response = await fetch(
            `${API_BASE_URL}/cart/`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        if (response.status === 401) {
            console.error("Session expired. Please login again.");
            return;
        }

        const data = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load cart.");
        }

        cartItems = data.items || [];
        updateCart();

    } catch (error) {
        console.error("Cart Loading Error:", error);
    }
}


// ==========================================
// 7. UPDATE CART DISPLAY
// ==========================================

function updateCart() {
    let total = 0;
    let totalQuantity = 0;

    cartItems.forEach(function(item) {
        const price = Number(item.product?.price) || 0;
        const quantity = Number(item.quantity) || 0;

        total += price * quantity;
        totalQuantity += quantity;
    });

    if (cartDisplay) {
        cartDisplay.textContent = totalQuantity;
    }

    if (cartItemsContainer) {
        cartItemsContainer.innerHTML = "";

        if (cartItems.length === 0) {
            cartItemsContainer.innerHTML =
                "<p>Your cart is empty!</p>";
        } else {
            cartItems.forEach(function(item) {
                const product = item.product || {};
                const price = Number(product.price) || 0;
                const quantity = Number(item.quantity) || 0;
                const itemTotal = price * quantity;

                cartItemsContainer.innerHTML += `
                    <div class="cart-item">
                        <h3>${escapeHTML(product.name)}</h3>

                        <p>Price: ₹${price.toFixed(2)}</p>
                        <p>Quantity: ${quantity}</p>
                        <p>Subtotal: ₹${itemTotal.toFixed(2)}</p>

                        <button type="button"
                            data-action="increase"
                            data-id="${item.id}">+</button>

                        <button type="button"
                            data-action="decrease"
                            data-id="${item.id}">-</button>

                        <button type="button"
                            data-action="remove"
                            data-id="${item.id}">Remove</button>
                    </div>
                `;
            });
        }
    }

    if (cartTotal) {
        cartTotal.textContent = total.toFixed(2);
    }

    if (cartTotalCopy) {
        cartTotalCopy.textContent = total.toFixed(2);
    }
}


// ==========================================
// 8. ADD PRODUCT TO BACKEND CART
// ==========================================

async function addToCart(productId, quantity = 1) {
    if (!localStorage.getItem("accessToken")) {
        alert("Please login first.");
        window.location.href = "login.html";
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/cart/add/`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    product_id: productId,
                    quantity: quantity
                })
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            alert("Session expired. Please login again.");
            return;
        }

        if (!response.ok) {
            alert(data.error || "Unable to add product to cart.");
            return;
        }

        alert("Product added to cart successfully!");
        await loadCart();

    } catch (error) {
        console.error("Add to Cart Error:", error);
        alert("Cannot connect to Django backend.");
    }
}


// ==========================================
// 9. ADD TO CART BUTTONS ON HOME PAGE
// ==========================================

const productCards = document.querySelectorAll(".product-card");

productCards.forEach(function(card) {
    const buttons = card.querySelectorAll("button");

    buttons.forEach(function(button) {
        button.addEventListener("click", function() {
            const buttonText = button.textContent.trim().toLowerCase();

            if (!buttonText.includes("add to cart")) return;

            const productName =
                card.querySelector("h3")?.textContent.trim();

            const productId = productIdMap[productName];

            if (!productId) {
                alert("This product is not available in the backend database yet.");
                return;
            }

            addToCart(productId, 1);
        });
    });
});


// ==========================================
// 10. INCREASE, DECREASE AND REMOVE CART ITEMS
// ==========================================

if (cartItemsContainer) {
    cartItemsContainer.addEventListener("click", async function(event) {
        const button = event.target.closest("button");

        if (!button) return;

        const action = button.dataset.action;
        const itemId = button.dataset.id;

        if (!action || !itemId) return;

        const item = cartItems.find(function(cartItem) {
            return cartItem.id === Number(itemId);
        });

        if (!item) return;

        try {
            let response;

            if (action === "increase") {
                response = await fetch(
                    `${API_BASE_URL}/cart/update/${itemId}/`,
                    {
                        method: "PATCH",
                        headers: getAuthHeaders(),
                        body: JSON.stringify({
                            quantity: item.quantity + 1
                        })
                    }
                );

            } else if (action === "decrease") {
                if (item.quantity === 1) {
                    response = await fetch(
                        `${API_BASE_URL}/cart/remove/${itemId}/`,
                        {
                            method: "DELETE",
                            headers: getAuthHeaders()
                        }
                    );
                } else {
                    response = await fetch(
                        `${API_BASE_URL}/cart/update/${itemId}/`,
                        {
                            method: "PATCH",
                            headers: getAuthHeaders(),
                            body: JSON.stringify({
                                quantity: item.quantity - 1
                            })
                        }
                    );
                }

            } else if (action === "remove") {
                response = await fetch(
                    `${API_BASE_URL}/cart/remove/${itemId}/`,
                    {
                        method: "DELETE",
                        headers: getAuthHeaders()
                    }
                );
            }

            const data = response.status === 204
                ? {}
                : await response.json();

            if (!response.ok) {
                alert(data.error || "Cart update failed.");
                return;
            }

            await loadCart();

        } catch (error) {
            console.error("Cart Update Error:", error);
            alert("Unable to update cart.");
        }
    });
}


// ==========================================
// 11. PRODUCT SEARCH AND CATEGORY FILTER
// ==========================================

const searchInput = document.getElementById("search-input");
const categoryButtons = document.querySelectorAll(".category-btn");

let selectedCategory = "all";

function filterProducts() {
    const searchValue = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    productCards.forEach(function(card) {
        const productName =
            card.querySelector("h3")?.textContent.toLowerCase() || "";

        const productCategory = card.dataset.category;

        const matchesSearch = productName.includes(searchValue);

        const matchesCategory =
            selectedCategory === "all" ||
            productCategory === selectedCategory;

        card.style.display =
            matchesSearch && matchesCategory ? "block" : "none";
    });
}

if (searchInput) {
    searchInput.addEventListener("input", filterProducts);
}

categoryButtons.forEach(function(button) {
    button.addEventListener("click", function() {
        selectedCategory = button.dataset.category;

        categoryButtons.forEach(function(btn) {
            btn.classList.remove("active");
        });

        button.classList.add("active");
        filterProducts();
    });
});


// ==========================================
// 12. USER ACCOUNT DISPLAY
// ==========================================

const userAccount = document.getElementById("user-account");
const welcomeUser = document.getElementById("welcome-user");
const logoutButton = document.getElementById("logout-btn");

if (currentUser && userAccount) {
    userAccount.hidden = false;

    if (welcomeUser) {
        welcomeUser.textContent = "Welcome, " + currentUser.name;
    }
}


// ==========================================
// 13. LOGOUT FUNCTIONALITY
// ==========================================

if (logoutButton) {
    logoutButton.addEventListener("click", function() {
        sessionStorage.removeItem("loggedInUser");

        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");

        alert("You have logged out successfully!");
        window.location.href = "login.html";
    });
}


// ==========================================
// 14. CHECKOUT BUTTON
// ==========================================

const checkoutButton = document.getElementById("checkout-btn");

if (checkoutButton) {
    checkoutButton.addEventListener("click", function() {
        if (cartItems.length === 0) {
            alert("Your cart is empty!");
            return;
        }

        window.location.href = "checkout.html";
    });
}


// ==========================================
// 15. PLACE ORDER + PAYMENT INTEGRATION
// ==========================================

const checkoutForm = document.getElementById("checkout-form");

if (checkoutForm) {
    checkoutForm.addEventListener("submit", async function(event) {
        event.preventDefault();

        if (!localStorage.getItem("accessToken")) {
            alert("Please login first.");
            window.location.href = "login.html";
            return;
        }

        if (cartItems.length === 0) {
            alert("Your cart is empty!");
            return;
        }

        const selectedPayment = document.querySelector(
            'input[name="payment-method"]:checked'
        );

        if (!selectedPayment) {
            alert("Please select a payment method.");
            return;
        }

        const paymentMethod = selectedPayment.value;
        const submitButton = document.getElementById("place-order-btn");

        if (!submitButton) {
            alert("Place Order button was not found.");
            return;
        }

        try {
            submitButton.disabled = true;
            submitButton.textContent = "Processing...";

            // STEP 1: PLACE ORDER

            const orderResponse = await fetch(
                `${API_BASE_URL}/orders/place/`,
                {
                    method: "POST",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({})
                }
            );

            const orderData = await orderResponse.json();

            if (orderResponse.status === 401) {
                alert("Session expired. Please login again.");
                window.location.href = "login.html";
                return;
            }

            if (!orderResponse.ok) {
                throw new Error(
                    orderData.error || "Unable to place order."
                );
            }

            const order = orderData.order;

            // STEP 2: PAYMENT REQUEST

            const paymentResponse = await fetch(
                `${API_BASE_URL}/payments/make-payment/`,
                {
                    method: "POST",
                    headers: getAuthHeaders(),
                    body: JSON.stringify({
                        order_id: order.id,
                        payment_method: paymentMethod
                    })
                }
            );

            const paymentData = await paymentResponse.json();

            if (!paymentResponse.ok) {
                localStorage.setItem(
                    "latestOrder",
                    JSON.stringify({
                        orderId: order.id,
                        total: order.total_amount,
                        orderDate: order.created_at,
                        status: order.status,
                        items: order.items || [],
                        paymentMethod: paymentMethod,
                        paymentStatus: "Not created"
                    })
                );

                alert(
                    "Order placed, but payment setup failed: " +
                    (paymentData.error || "Please check My Orders.")
                );

                window.location.href = "my-orders.html";
                return;
            }

            // STEP 3: SAVE ORDER AND PAYMENT DETAILS

            const latestOrder = {
                orderId: order.id,
                total: order.total_amount,
                orderDate: order.created_at,
                status: paymentData.order_status || order.status,
                items: order.items || [],
                paymentMethod: paymentMethod,
                paymentStatus: paymentData.payment.status,
                transactionId: paymentData.payment.transaction_id
            };

            localStorage.setItem(
                "latestOrder",
                JSON.stringify(latestOrder)
            );

            // STEP 4: REDIRECT TO ORDER SUCCESS PAGE

            alert(paymentData.message);

            window.location.href = "order-success.html";

        } catch (error) {
            console.error("Order/Payment Error:", error);
            alert(error.message || "Unable to process your order.");

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Place Order";
        }
    });
}


// ==========================================
// 16. ORDER SUCCESS PAGE
// ==========================================

const orderDetails = document.getElementById("order-details");

if (orderDetails) {
    try {
        const latestOrder = JSON.parse(
            localStorage.getItem("latestOrder") || "null"
        );

        if (latestOrder) {
            const orderProducts = (latestOrder.items || []).map(
                function(item) {
                    const product = item.product || {};

                    const quantity = Number(item.quantity) || 0;
                    const price = Number(item.price) || 0;

                    return `
                        <div class="order-product">
                            <h4>${escapeHTML(product.name || "Product")}</h4>

                            <p>Quantity: ${quantity}</p>

                            <p>Price: ₹${price.toFixed(2)}</p>

                            <p>
                                Subtotal: ₹${(price * quantity).toFixed(2)}
                            </p>
                        </div>
                    `;
                }
            ).join("");

            const paymentMethod =
                latestOrder.paymentMethod || "Not available";

            const paymentStatus =
                latestOrder.paymentStatus || "Not available";

            const orderStatus =
                latestOrder.status || "Pending";

            const isCOD = paymentMethod === "COD";

            orderDetails.innerHTML = `
                <h3>Order Information</h3>

                <p>
                    <strong>Order ID:</strong>
                    ${escapeHTML(latestOrder.orderId)}
                </p>

                <p>
                    <strong>Order Date:</strong>
                    ${escapeHTML(formatDate(latestOrder.orderDate))}
                </p>

                <p>
                    <strong>Order Status:</strong>
                    ${escapeHTML(orderStatus)}
                </p>

                <hr>

                <h3>Payment Information</h3>

                <p>
                    <strong>Payment Method:</strong>
                    ${escapeHTML(paymentMethod)}
                </p>

                <p>
                    <strong>Payment Status:</strong>
                    ${escapeHTML(paymentStatus)}
                </p>

                ${
                    isCOD
                    ? `<p><strong>Note:</strong> Payment will be collected on delivery.</p>`
                    : ""
                }

                <hr>

                <h3>Ordered Products</h3>

                ${orderProducts || "<p>Product details unavailable.</p>"}

                <hr>

                <h3>
                    Total Amount:
                    ₹${Number(latestOrder.total || 0).toFixed(2)}
                </h3>

                <p>Your order has been placed successfully!</p>
            `;

        } else {
            orderDetails.innerHTML = `
                <p>No recent order details found.</p>
                <p>Please visit My Orders to check your purchases.</p>
            `;
        }

    } catch (error) {
        console.error("Order Success Page Error:", error);

        orderDetails.innerHTML =
            "<p>Unable to display order details.</p>";
    }
}


// ==========================================
// 17. MY ORDERS PAGE - DJANGO BACKEND
// ==========================================

const myOrdersContainer =
    document.getElementById("my-orders-container");

async function loadMyOrders() {
    if (!myOrdersContainer) return;

    if (!localStorage.getItem("accessToken")) {
        myOrdersContainer.innerHTML =
            "<p>Please login to view your orders.</p>";
        return;
    }

    try {
        myOrdersContainer.innerHTML =
            "<p>Loading your orders...</p>";

        const response = await fetch(
            `${API_BASE_URL}/orders/my-orders/`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            myOrdersContainer.innerHTML =
                "<p>Your session has expired. Please login again.</p>";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to fetch orders.");
        }

        const myOrders = data.orders || [];

        myOrdersContainer.innerHTML = "";

        if (myOrders.length === 0) {
            myOrdersContainer.innerHTML =
                "<p>You have not placed any orders yet!</p>";
            return;
        }

        myOrders.forEach(function(order) {
            const status = String(order.status || "Unknown");
            const normalizedStatus = status.toLowerCase();

            let statusClass = "status-other";

            if (normalizedStatus === "pending") {
                statusClass = "status-pending";
            } else if (
                ["paid", "completed", "success", "successful", "confirmed", "shipped", "delivered"].includes(normalizedStatus)
            ) {
                statusClass = "status-paid";
            } else if (normalizedStatus === "cancelled") {
                statusClass = "status-cancelled";
            }

            const productDetails = (order.items || []).map(
                function(item) {
                    const product = item.product || {};
                    const quantity = Number(item.quantity) || 0;
                    const price = Number(item.price) || 0;

                    return `
                        <div class="order-product">
                            <h4>${escapeHTML(product.name || "Product")}</h4>
                            <p>Quantity: ${quantity}</p>
                            <p>Price: ₹${price.toFixed(2)}</p>
                        </div>
                    `;
                }
            ).join("");

            myOrdersContainer.innerHTML += `
                <div class="cart-item">
                    <h3>Order ID: ${escapeHTML(order.id)}</h3>

                    <h4>Ordered Products</h4>

                    ${productDetails || "<p>No products found.</p>"}

                    <p class="order-total">
                        Total: ₹${(Number(order.total_amount) || 0).toFixed(2)}
                    </p>

                    <p class="order-status-row">
                        Status:
                        <span class="order-status ${statusClass}">
                            ${escapeHTML(status)}
                        </span>
                    </p>

                    <p class="order-date">
                        Order Date: ${escapeHTML(formatDate(order.created_at))}
                    </p>
                </div>
            `;
        });

    } catch (error) {
        console.error("My Orders Error:", error);

        myOrdersContainer.innerHTML =
            "<p>Unable to load your orders.</p>";
    }
}

loadMyOrders();


// ==========================================
// 18. PRODUCT DETAILS + REVIEWS & RATINGS
// ==========================================

const productDetails = document.getElementById("product-details");

if (productDetails) {
    const productSlug =
        new URLSearchParams(window.location.search).get("id");

    const products = {
        shoes: {
            id: 1,
            name: "Stylish Shoes",
            price: 1498.89,
            image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
            description: "Comfortable and stylish shoes for everyday use."
        },
        bags: {
            id: 2,
            name: "Fashion Bag",
            price: 1999,
            image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=500",
            description: "A beautiful and fashionable bag for your daily needs."
        },
        watches: {
            id: 3,
            name: "Classic Watch",
            price: 1999,
            image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=500",
            description: "A classic watch with an elegant and timeless design."
        }
    };

    const product = products[productSlug];

    if (product) {
        productDetails.innerHTML = `
            <img src="${product.image}" alt="${escapeHTML(product.name)}">
            <h1>${escapeHTML(product.name)}</h1>
            <h2>₹${Number(product.price).toFixed(2)}</h2>
            <p>${escapeHTML(product.description)}</p>

            <button type="button" id="details-add-cart">Add to Cart</button>

            <hr>

            <section id="product-reviews">
                <h2>Customer Reviews & Ratings</h2>
                <div id="reviews-list">Loading reviews...</div>

                <hr>

                <h3>Write Your Review</h3>

                <form id="review-form">
                    <label for="review-rating">Select Rating:</label>

                    <select id="review-rating" required>
                        <option value="">Choose stars</option>
                        <option value="5">★★★★★ - Excellent</option>
                        <option value="4">★★★★ - Very Good</option>
                        <option value="3">★★★ - Good</option>
                        <option value="2">★★ - Average</option>
                        <option value="1">★ - Poor</option>
                    </select>

                    <br><br>

                    <label for="review-comment">Your Comment:</label>

                    <textarea id="review-comment"
                        placeholder="Write your experience..."
                        required></textarea>

                    <br><br>

                    <button type="submit">Submit Review</button>
                </form>
            </section>
        `;

        document.getElementById("details-add-cart")
            .addEventListener("click", function() {
                addToCart(product.id, 1);
            });

        function getCurrentUser() {
            try {
                return JSON.parse(
                    sessionStorage.getItem("loggedInUser") || "null"
                );
            } catch (error) {
                return null;
            }
        }

        async function loadProductReviews() {
            const reviewsList = document.getElementById("reviews-list");

            try {
                const response = await fetch(
                    `${API_BASE_URL}/reviews/product/${product.id}/`
                );

                const data = await response.json();

                if (!response.ok) {
                    throw new Error("Unable to load reviews.");
                }

                const reviews = data.reviews || [];
                const loggedInUser = getCurrentUser();

                if (reviews.length === 0) {
                    reviewsList.innerHTML =
                        "<p>No reviews yet. Be the first to review!</p>";
                    return;
                }

                reviewsList.innerHTML = reviews.map(function(review) {
                    const rating = Math.min(
                        5,
                        Math.max(0, Number(review.rating) || 0)
                    );

                    const isOwner = loggedInUser &&
                        loggedInUser.username === review.username;

                    return `
                        <div class="cart-item">
                            <h3>${escapeHTML(review.username || "Customer")}</h3>

                            <p>
                                <strong>Rating:</strong>
                                ${"★".repeat(rating)}
                                ${"☆".repeat(5 - rating)}
                            </p>

                            <p>${escapeHTML(review.comment)}</p>

                            <small>${escapeHTML(review.created_at || "")}</small>

                            ${isOwner ? `
                                <br><br>

                                <button type="button"
                                    class="edit-review-btn"
                                    data-id="${Number(review.id)}"
                                    data-rating="${rating}"
                                    data-comment="${encodeURIComponent(review.comment)}">
                                    Edit Review
                                </button>

                                <button type="button"
                                    class="delete-review-btn"
                                    data-id="${Number(review.id)}">
                                    Delete Review
                                </button>
                            ` : ""}
                        </div>
                    `;
                }).join("");

            } catch (error) {
                console.error("Reviews Loading Error:", error);
                reviewsList.innerHTML =
                    "<p>Unable to load reviews.</p>";
            }
        }

        // SUBMIT REVIEW

        document.getElementById("review-form")
            .addEventListener("submit", async function(event) {
                event.preventDefault();

                if (!localStorage.getItem("accessToken")) {
                    alert("Please login to submit a review.");
                    window.location.href = "login.html";
                    return;
                }

                const rating =
                    document.getElementById("review-rating").value;

                const comment =
                    document.getElementById("review-comment").value.trim();

                if (!rating || !comment) {
                    alert("Please enter rating and comment.");
                    return;
                }

                try {
                    const response = await fetch(
                        `${API_BASE_URL}/reviews/add/`,
                        {
                            method: "POST",
                            headers: getAuthHeaders(),
                            body: JSON.stringify({
                                product_id: product.id,
                                rating: Number(rating),
                                comment: comment
                            })
                        }
                    );

                    const data = await response.json();

                    if (!response.ok) {
                        alert(data.error || "Unable to submit review.");
                        return;
                    }

                    alert("Review submitted successfully!");
                    this.reset();
                    await loadProductReviews();

                } catch (error) {
                    console.error(error);
                    alert("Unable to connect to backend.");
                }
            });

        // EDIT AND DELETE REVIEW

        document.getElementById("reviews-list")
            .addEventListener("click", async function(event) {
                const editButton =
                    event.target.closest(".edit-review-btn");

                const deleteButton =
                    event.target.closest(".delete-review-btn");

                if (editButton) {
                    const reviewId = editButton.dataset.id;
                    const oldRating = editButton.dataset.rating;

                    const oldComment =
                        decodeURIComponent(editButton.dataset.comment);

                    const newRating =
                        prompt("Enter new rating (1 to 5):", oldRating);

                    if (newRating === null) return;

                    const rating = Number(newRating);

                    if (
                        !Number.isInteger(rating) ||
                        rating < 1 ||
                        rating > 5
                    ) {
                        alert("Rating must be between 1 and 5.");
                        return;
                    }

                    const newComment =
                        prompt("Edit your comment:", oldComment);

                    if (newComment === null) return;

                    if (!newComment.trim()) {
                        alert("Comment cannot be empty.");
                        return;
                    }

                    try {
                        const response = await fetch(
                            `${API_BASE_URL}/reviews/update/${reviewId}/`,
                            {
                                method: "PATCH",
                                headers: getAuthHeaders(),
                                body: JSON.stringify({
                                    rating: rating,
                                    comment: newComment.trim()
                                })
                            }
                        );

                        const data = await response.json();

                        if (!response.ok) {
                            alert(data.error || "Unable to update review.");
                            return;
                        }

                        alert("Review updated successfully!");
                        await loadProductReviews();

                    } catch (error) {
                        console.error(error);
                        alert("Unable to connect to backend.");
                    }
                }

                if (deleteButton) {
                    const reviewId = deleteButton.dataset.id;

                    if (!confirm("Are you sure you want to delete your review?")) {
                        return;
                    }

                    try {
                        const response = await fetch(
                            `${API_BASE_URL}/reviews/delete/${reviewId}/`,
                            {
                                method: "DELETE",
                                headers: getAuthHeaders()
                            }
                        );

                        if (!response.ok) {
                            const data = await response.json();
                            alert(data.error || "Unable to delete review.");
                            return;
                        }

                        alert("Review deleted successfully!");
                        await loadProductReviews();

                    } catch (error) {
                        console.error(error);
                        alert("Unable to connect to backend.");
                    }
                }
            });

        loadProductReviews();

    } else {
        productDetails.innerHTML = "<h2>Product not found!</h2>";
    }
}


// ==========================================
// 19. INITIALIZE WEBSITE
// ==========================================

if (localStorage.getItem("accessToken")) {
    loadCart();
}


// ==========================================
// 20. WISHLIST - DJANGO BACKEND INTEGRATION
// ==========================================

const wishlistContainer =
    document.getElementById("wishlist-items");

const wishlistCount =
    document.getElementById("wishlist-count");

let wishlistItems = [];


// LOAD WISHLIST

async function loadWishlist() {
    if (!wishlistContainer) return;

    if (!localStorage.getItem("accessToken")) {
        wishlistContainer.innerHTML =
            "<p>Please login to view your wishlist.</p>";
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/wishlist/`,
            {
                method: "GET",
                headers: getAuthHeaders()
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to load wishlist.");
        }

        wishlistItems = data.wishlist || [];
        displayWishlist();

    } catch (error) {
        console.error("Wishlist Error:", error);

        wishlistContainer.innerHTML =
            "<p>Unable to load wishlist.</p>";
    }
}


// DISPLAY WISHLIST

function displayWishlist() {
    if (!wishlistContainer) return;

    if (wishlistCount) {
        wishlistCount.textContent =
            "Wishlist Items: " + wishlistItems.length;
    }

    if (wishlistItems.length === 0) {
        wishlistContainer.innerHTML =
            "<p>Your wishlist is empty!</p>";
        return;
    }

    wishlistContainer.innerHTML =
        wishlistItems.map(function(item) {
            return `
                <div class="cart-item">
                    <h3>${escapeHTML(item.product_name)}</h3>

                    <button
                        type="button"
                        data-wishlist-remove="${item.id}">
                        Remove from Wishlist
                    </button>
                </div>
            `;
        }).join("");
}


// ADD TO WISHLIST

async function addToWishlist(productId) {
    if (!localStorage.getItem("accessToken")) {
        alert("Please login first.");
        window.location.href = "login.html";
        return;
    }

    try {
        const response = await fetch(
            `${API_BASE_URL}/wishlist/add/`,
            {
                method: "POST",
                headers: getAuthHeaders(),
                body: JSON.stringify({
                    product_id: productId
                })
            }
        );

        const data = await response.json();

        if (response.status === 401) {
            alert("Session expired. Please login again.");
            return;
        }

        if (!response.ok) {
            alert(data.error || "Unable to add to wishlist.");
            return;
        }

        alert(data.message);

        if (wishlistContainer) {
            await loadWishlist();
        }

    } catch (error) {
        console.error("Add Wishlist Error:", error);
        alert("Unable to connect to backend.");
    }
}


// REMOVE FROM WISHLIST

if (wishlistContainer) {
    wishlistContainer.addEventListener("click", async function(event) {
        const button = event.target.closest("[data-wishlist-remove]");

        if (!button) return;

        const itemId = button.dataset.wishlistRemove;

        try {
            const response = await fetch(
                `${API_BASE_URL}/wishlist/remove/${itemId}/`,
                {
                    method: "DELETE",
                    headers: getAuthHeaders()
                }
            );

            if (response.status === 401) {
                alert("Session expired. Please login again.");
                return;
            }

            if (!response.ok) {
                throw new Error("Unable to remove wishlist item.");
            }

            await loadWishlist();
            alert("Product removed from wishlist!");

        } catch (error) {
            console.error("Remove Wishlist Error:", error);
            alert("Unable to remove product.");
        }
    });
}


// LOAD WISHLIST PAGE

loadWishlist();


// ==========================================
// 21. WISHLIST BUTTONS ON PRODUCT CARDS
// ==========================================

productCards.forEach(function(card) {
    const productName =
        card.querySelector("h3")?.textContent.trim();

    const productId = productIdMap[productName];

    if (!productId) return;

    if (card.querySelector(".wishlist-btn")) return;

    const wishlistButton = document.createElement("button");

    wishlistButton.type = "button";
    wishlistButton.className = "wishlist-btn";
    wishlistButton.textContent = "❤️ Add to Wishlist";

    wishlistButton.addEventListener("click", function() {
        if (!localStorage.getItem("accessToken")) {
            alert("Please login first.");
            window.location.href = "login.html";
            return;
        }

        addToWishlist(productId);
    });

    card.appendChild(wishlistButton);
});

// ==========================================
// SHOP EASE - PAYMENT HISTORY
// ==========================================

async function loadPaymentHistory() {
    const paymentList = document.getElementById("payment-history-list");
    const message = document.getElementById("payment-history-message");

    if (!paymentList) return;

    const token = localStorage.getItem("accessToken");

    if (!token) {
        message.textContent = "Please login to view your payment history.";
        paymentList.innerHTML = "";
        return;
    }

    paymentList.innerHTML = "<p>Loading payment history...</p>";

    try {
        const response = await fetch(`${API_BASE_URL}/payments/history/`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Unable to load payment history.");
        }

        const payments = data.payments || [];

        if (payments.length === 0) {
            paymentList.innerHTML =
                '<div class="payment-empty">No payment history found.</div>';
            return;
        }

        paymentList.classList.add("payment-history-list");

        paymentList.innerHTML = payments.map(payment => {
            const status = (payment.status || "Pending").toLowerCase();

            const statusClass =
                status === "success" ? "success" :
                status === "failed" ? "failed" : "pending";

            const date = payment.created_at
                ? new Date(payment.created_at).toLocaleString()
                : "Not available";

            return `
                <div class="payment-card">
                    <h3>Payment Transaction</h3>

                    <p><strong>Payment ID:</strong> ${payment.id ?? "N/A"}</p>
                    <p><strong>Order ID:</strong> ${payment.order ?? "N/A"}</p>
                    <p><strong>Amount:</strong> ₹${payment.amount ?? "0"}</p>
                    <p><strong>Payment Method:</strong> ${payment.payment_method ?? "N/A"}</p>
                    <p><strong>Transaction ID:</strong> ${payment.transaction_id ?? "N/A"}</p>
                    <p><strong>Date:</strong> ${date}</p>

                    <p>
                        <strong>Status:</strong>
                        <span class="payment-status ${statusClass}">
                            ${payment.status || "Pending"}
                        </span>
                    </p>
                </div>
            `;
        }).join("");

    } catch (error) {
        paymentList.innerHTML =
            '<div class="payment-empty">Unable to load payment history. Please try again.</div>';

        message.textContent = error.message;
    }
}

document.addEventListener("DOMContentLoaded", function () {
    loadPaymentHistory();
});

// ==========================================
// SHOP EASE - USER PROFILE
// ==========================================

async function loadUserProfile() {
    const profileName = document.getElementById("profile-name");

    // Run only on the Profile page
    if (!profileName) return;

    const message = document.getElementById("profile-message");
    const token = localStorage.getItem("accessToken");

    if (!token) {
        message.textContent = "Please login to view your profile.";
        profileName.textContent = "Guest User";
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/accounts/profile/`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": "Bearer " + token
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || data.error || "Unable to load profile.");
        }

        const user = data.user || data;

        document.getElementById("profile-name").textContent =
            user.name || user.first_name || user.username || "User";

        document.getElementById("profile-full-name").textContent =
            user.name || user.first_name || "Not available";

        document.getElementById("profile-username").textContent =
            user.username || "Not available";

        document.getElementById("profile-email").textContent =
            user.email || "Not available";

        message.textContent = "";

    } catch (error) {
        message.textContent = error.message;
        profileName.textContent = "Profile";
    }
}

document.addEventListener("DOMContentLoaded", function () {
    loadUserProfile();
});