import { BrowserRouter, Route, Routes } from 'react-router-dom';
import {
  LayoutDashboard,
  Mail,
  Package,
  PlusCircle,
  ReceiptText,
  ShoppingBag,
  Store,
  User,
  Users,
  UtensilsCrossed,
} from 'lucide-react';

import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';

import PublicLayout from './layouts/PublicLayout';
import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './components/common/ProtectedRoute';

// Public Pages
import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import HowItWorksPage from './pages/public/HowItWorksPage';
import BrowseFoodPage from './pages/public/BrowseFoodPage';
import FoodDetailPage from './pages/public/FoodDetailPage';
import ContactPage from './pages/public/ContactPage';
import LoginPage from './pages/public/LoginPage';
import RegisterPage from './pages/public/RegisterPage';
import NotFoundPage from './pages/NotFoundPage';

// Customer Pages
import CustomerOverviewPage from './pages/customer/CustomerOverviewPage';
import CartPage from './pages/customer/CartPage';
import OrderHistoryPage from './pages/customer/OrderHistoryPage';
import OrderDetailPage from './pages/customer/OrderDetailPage';
import CustomerProfilePage from './pages/customer/CustomerProfilePage';

// Restaurant Pages
import RestaurantOverviewPage from './pages/restaurant/RestaurantOverviewPage';
import RestaurantListingsPage from './pages/restaurant/RestaurantListingsPage';
import RestaurantListingFormPage from './pages/restaurant/RestaurantListingFormPage';
import RestaurantOrdersPage from './pages/restaurant/RestaurantOrdersPage';
import RestaurantProfilePage from './pages/restaurant/RestaurantProfilePage';

// Admin Pages
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminRestaurantsPage from './pages/admin/AdminRestaurantsPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminListingsPage from './pages/admin/AdminListingsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminMessagesPage from './pages/admin/AdminMessagesPage';

const CUSTOMER_NAV = [
  { to: '/customer', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/customer/cart', label: 'My Cart', icon: ShoppingBag },
  { to: '/customer/orders', label: 'Order History', icon: ReceiptText },
  { to: '/customer/profile', label: 'Profile Settings', icon: User },
];

const RESTAURANT_NAV = [
  { to: '/restaurant', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/restaurant/listings', end: true, label: 'My Listings', icon: UtensilsCrossed },
  { to: '/restaurant/listings/new', label: 'Add Surplus Food', icon: PlusCircle },
  { to: '/restaurant/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/restaurant/profile', label: 'Restaurant Profile', icon: Store },
];

const ADMIN_NAV = [
  { to: '/admin', end: true, label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/restaurants', label: 'Restaurants', icon: Store },
  { to: '/admin/customers', label: 'Customers', icon: Users },
  { to: '/admin/listings', label: 'Food Listings', icon: Package },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { to: '/admin/messages', label: 'Inquiries', icon: Mail },
];

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <Routes>
              {/* Public Marketplace */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/how-it-works" element={<HowItWorksPage />} />
                <Route path="/browse" element={<BrowseFoodPage />} />
                <Route path="/food/:id" element={<FoodDetailPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/customer/cart" element={<CartPage />} />
              </Route>

              {/* Customer Dashboard */}
              <Route
                path="/customer"
                element={
                  <ProtectedRoute allowedRoles={['customer']}>
                    <DashboardLayout
                      roleLabel="Customer"
                      title="Customer Dashboard"
                      navItems={CUSTOMER_NAV}
                    />
                  </ProtectedRoute>
                }
              >
                <Route index element={<CustomerOverviewPage />} />
                <Route path="orders" element={<OrderHistoryPage />} />
                <Route path="orders/:id" element={<OrderDetailPage />} />
                <Route path="profile" element={<CustomerProfilePage />} />
              </Route>

              {/* Restaurant Dashboard */}
              <Route
                path="/restaurant"
                element={
                  <ProtectedRoute allowedRoles={['restaurant']}>
                    <DashboardLayout
                      roleLabel="Restaurant Partner"
                      title="Restaurant Dashboard"
                      navItems={RESTAURANT_NAV}
                    />
                  </ProtectedRoute>
                }
              >
                <Route index element={<RestaurantOverviewPage />} />
                <Route path="listings" element={<RestaurantListingsPage />} />
                <Route path="listings/new" element={<RestaurantListingFormPage />} />
                <Route path="listings/:id/edit" element={<RestaurantListingFormPage />} />
                <Route path="orders" element={<RestaurantOrdersPage />} />
                <Route path="profile" element={<RestaurantProfilePage />} />
              </Route>

              {/* Admin Dashboard */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardLayout
                      roleLabel="Platform Admin"
                      title="Admin Dashboard"
                      navItems={ADMIN_NAV}
                    />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminOverviewPage />} />
                <Route path="restaurants" element={<AdminRestaurantsPage />} />
                <Route path="customers" element={<AdminCustomersPage />} />
                <Route path="listings" element={<AdminListingsPage />} />
                <Route path="orders" element={<AdminOrdersPage />} />
                <Route path="messages" element={<AdminMessagesPage />} />
              </Route>

              {/* Fallback */}
              <Route element={<PublicLayout />}>
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Routes>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
