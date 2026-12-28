import "./App.css";
import Dashboard from "./pages/Dashboard/Dashboard";
import { Route, Routes } from "react-router";
import UserLayout from "./pages/UserLayout/UserLayout";
import BookPage from "./pages/Book/BookPage";
import MyLoans from "./pages/MyLoans/MyLoans";
import MyReservations from "./pages/MyReservations/MyReservations";
import BookDetails from "./pages/BookDetails/BookDetails";
import Wishlist from "./pages/Wishlist/Wishlist";
import MyFines from "./pages/MyFines/MyFines";
import Subscription from "./pages/Subscription/Subscription";
import UserProfile from "./pages/UserProfile/UserProfile";
import Login from "./pages/UserAuthentication/Login";
import ForgotPassword from "./pages/UserAuthentication/ForgotPassword";
import ResetPassword from "./pages/UserAuthentication/ResetPassword";
import PaymentResult from "./pages/Payments/PaymentResult";
import Settings from "./pages/Settings/Settings";
import NotFound from "./pages/PageNotFound/NotFound";
import RequireAuth from "./routes/RequireAuth";
import RequireAdmin from "./routes/RequireAdmin";
import {
  adminNavItems,
  adminSecondaryItems,
} from "./pages/Admin/adminNavItems";
import AdminDashboard from "./pages/Admin/AdminDashboard";
import AdminBookPage from "./pages/Admin/Books/AdminBookPage";
import AdminLoanPage from "./pages/Admin/Loans/AdminLoanPage";
import AdminFinePage from "./pages/Admin/Fines/AdminFinePage";
import AdminReservationPage from "./pages/Admin/Reservations/AdminReservationPage";
import AdminUserPage from "./pages/Admin/Users/AdminUserPage";
import AdminSubscriptionPage from "./pages/Admin/Subscriptions/AdminSubscriptionPage";
import AdminPaymentPage from "./pages/Admin/Payments/AdminPaymentPage";

function App() {
  return (
    <>
      <Routes>
        {/* User routes */}
        <Route element={<RequireAuth />}>
          <Route element={<UserLayout showAdminLink />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/books" element={<BookPage />} />
            <Route path="/books/:id" element={<BookDetails />} />
            <Route path="/my-loans" element={<MyLoans />} />
            <Route path="/my-reservations" element={<MyReservations />} />
            <Route path="/my-fines" element={<MyFines />} />
            <Route path="/subscriptions" element={<Subscription />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="/payment/result" element={<PaymentResult />} />
            <Route path="/settings" element={<Settings />} />
          </Route>
          <Route element={<RequireAdmin />}>
            <Route
              element={
                <UserLayout
                  navItems={adminNavItems}
                  secondaryNavItems={adminSecondaryItems}
                />
              }
            >
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/books" element={<AdminBookPage />} />
              <Route path="/admin/loans" element={<AdminLoanPage />} />
              <Route
                path="/admin/reservations"
                element={<AdminReservationPage />}
              />
              <Route path="/admin/fines" element={<AdminFinePage />} />
              <Route
                path="/admin/subscriptions"
                element={<AdminSubscriptionPage />}
              />
              <Route path="/admin/payments" element={<AdminPaymentPage />} />
              <Route path="/admin/users" element={<AdminUserPage />} />
              <Route path="/admin/profile" element={<UserProfile />} />
              <Route path="/admin/settings" element={<Settings />} />
            </Route>
          </Route>
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
