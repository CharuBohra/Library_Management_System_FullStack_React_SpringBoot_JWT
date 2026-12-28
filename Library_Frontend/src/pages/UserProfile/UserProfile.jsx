import { Button } from "@mui/material";
import { formatDate, formatDateTime } from "../../utils/formatDate";
import { getInitials } from "../../utils/getInitials";
import PageContainer from "../components/PageContainer";
import { formatMoney } from "../../utils/formatMoney";
import StatCard from "../components/StatCard";
import { useAuth } from "../../hooks/useAuth";
import { useState } from "react";
import { useEffect } from "react";
import { getMyLoans } from "../../api/loanApi";
import { getMyReservations } from "../../api/reservationApi";
import { getWishlistCount } from "../../api/wishlistApi";
import { getMyFines } from "../../api/finesApi";
import { getActiveSubscription } from "../../api/subscriptionApi";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { useNavigate } from "react-router";
import { forgotPassword } from "../../api/authApi";

const UserProfile = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [reloadCount, setReloadCount] = useState(0);
  const [sending, setSending] = useState(false);
  const [resetMessage, setResetMessage] = useState(null); //{type:"success| error",text}
  const [result, setResult] = useState({
    key: null,
    loans: [],
    reservations: [],
    wishlistCount: 0,
    fines: [],
    subscription: null,
    error: null,
  });
  const requestKey = `${reloadCount}`;

  const isAdmin = user.role === "ADMIN";

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handleReset = async () => {
    setSending(true);
    setResetMessage(null);
    try {
      await forgotPassword(user.email);
      setResetMessage({
        type: "success",
        text: `Reset link sent to ${user.email}`,
      });
    } catch (error) {
      setResetMessage({
        type: "error",
        text: getErrorMessage(error),
      });
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (isAdmin) return;
    let ignore = false;
    const load = async () => {
      try {
        const [
          loansPage,
          reservationsPage,
          wishlistCount,
          fines,
          subscription,
        ] = await Promise.all([
          getMyLoans({ page: 0, size: 50 }),
          getMyReservations({ page: 0, size: 50 }),
          getWishlistCount({ size: 1 }),
          getMyFines(),
          getActiveSubscription(),
        ]);
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: loansPage.content,
            reservations: reservationsPage.content,
            wishlistCount: wishlistCount,
            fines: fines,
            subscription: subscription,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: [],
            reservations: [],
            wishlistCount: 0,
            fines: [],
            subscription: null,
            error: getErrorMessage(error),
          });
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [requestKey, isAdmin]);

  const loans = result.loans;
  const reservations = result.reservations;
  const fines = result.fines;
  const activeSubscription = result.subscription;

  const loading = result.key !== requestKey;
  const activeLoanCount = loans.filter((l) =>
    ["CHECKED_OUT", "OVERDUE"].includes(l.status),
  ).length;
  const activeReservationCount = reservations.filter(
    (r) => r.status === "PENDING" || (r.status === "AVAILABLE" && !r.isExpired),
  ).length;
  const wishlistCount = result.wishlistCount;
  const finesDue = fines
    .filter((f) => f.status !== "WAIVED")
    .reduce((sum, f) => sum + f.amountOutstanding, 0);

  const ROLE_LABELS = {
    CUSTOMER: "Customer",
    ADMIN: "Admin",
  };

  const profileStats = [
    {
      id: "loans",
      label: "Current Loans",
      value: activeLoanCount,
      classes: "text-indigo-600",
      to: "/my-loans",
      linkText: "My Loans",
    },
    {
      id: "reservations",
      label: "Reservations",
      value: activeReservationCount,
      classes: "text-amber-700",
      to: "/my-reservations",
      linkText: "My Reservations",
    },
    {
      id: "wishlist",
      label: "Wishlist",
      value: wishlistCount,
      classes: "text-pink-700",
      to: "/wishlist",
      linkText: "Wishlist",
    },
    {
      id: "fines",
      label: "Fines Due",
      value: formatMoney(finesDue),
      classes: "text-red-700",
      to: "/my-fines",
      linkText: "My Fines",
    },
  ];

  const getPlanText = () => {
    if (loading) return "Loading..";
    if (result.error) return "Couldn't load";
    if (activeSubscription?.planName)
      return `${activeSubscription.planName} · until ${formatDate(activeSubscription.endDate)}`;
    return "No active plan";
  };

  const accountDetails = [
    { label: "Full name", value: user.fullName },
    { label: "Email", value: user.email },
    { label: "Phone", value: user.phone || "Not Provided" },
    // Members only: admins have no subscription, and their stats aren't fetched
    ...(isAdmin ? [] : [{ label: "Current plan", value: getPlanText() }]),
  ];

  const renderProfileGrids = () => {
    // 1. Loading
    if (loading) {
      return (
        <div className="p-8 text-gray-600 text-center">Loading your stats…</div>
      );
    }
    // 2. Error
    if (result.error) {
      return (
        <div
          role="alert"
          className="p-6 rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3"
        >
          <p className="text-red-700 font-semibold">{result.error}</p>
          <button
            type="button"
            onClick={() => setReloadCount((prev) => prev + 1)}
            className="px-4 py-2 text-white rounded-lg font-semibold bg-indigo-600 hover:bg-indigo-700 "
          >
            Try again
          </button>
        </div>
      );
    }
    return (
      <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-5 mt-8">
        {profileStats.map((profileTab) => (
          <StatCard
            key={profileTab.id}
            label={profileTab.label}
            value={profileTab.value}
            valueClass={profileTab.classes}
            to={profileTab.to}
            linkText={profileTab.linkText}
          />
        ))}
      </div>
    );
  };
  return (
    <div className="min-h-screen bg-linear-to-br from-indigo-100 via-white to-purple-100 py-8">
      <PageContainer>
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex flex-wrap items-start gap-6">
            <div className="text-4xl flex items-center justify-center font-extrabold rounded-full w-26 h-26 bg-indigo-700 text-white">
              {getInitials(user.fullName)}
            </div>
            <div className="flex flex-col flex-1 gap-2">
              <div className="flex flex-wrap items-center min-w-0 gap-3">
                <h1 className="text-4xl font-extrabold text-gray-900 ">
                  {user.fullName}
                </h1>
                <span className="inline-flex px-2.5 py-1 font-semibold items-center gap-1.5 rounded-full text-xs bg-indigo-100 text-indigo-700">
                  {ROLE_LABELS[user.role] ?? user.role}
                </span>
              </div>
              <span className="text-gray-700 text-lg">{user.email}</span>
              <span className="text-gray-600 text-sm">
                Last login {formatDateTime(user.lastLogin)}
              </span>
            </div>
          </div>
        </div>
        {!isAdmin && renderProfileGrids()}
        <div className="flex flex-wrap mt-8 gap-6 w-full ">
          <div className="flex flex-col flex-1 min-w-0 basis-96 bg-white rounded-lg shadow-md p-8 gap-5">
            <h2 className="text-2xl font-bold text-gray-900">
              Account Details
            </h2>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-x-10 gap-y-5">
              {accountDetails.map((detail) => (
                <div key={detail.label} className="flex flex-col gap-1 ">
                  <span className=" text-xs font-semibold uppercase tracking-wide text-gray-500 ">
                    {detail.label}
                  </span>
                  <span className="font-semibold text-base text-gray-900">
                    {detail.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col w-full sm:w-80 shrink-0 bg-white rounded-lg shadow-md p-8 gap-3">
            <h2 className="text-2xl font-bold text-gray-900">Security</h2>
            <p className="text-sm text-gray-500">
              We'll email a reset link to {user.email}
            </p>
            <Button
              variant="outlined"
              fullWidth
              onClick={handleReset}
              disabled={sending}
              sx={{
                py: 1,
                bgcolor: "white",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                "&:hover": {
                  bgcolor: "#EEF2FF",
                },
              }}
            >
              {sending ? "Sending.." : "Send password reset link"}
            </Button>
            {resetMessage && (
              <div
                role="status"
                className={`text-sm p-3 rounded-lg border ${resetMessage.type === "success" ? "text-green-700 border-green-700 bg-green-50" : "text-red-700 border-red-700 bg-red-50"}`}
              >
                {resetMessage.text}
              </div>
            )}
            <Button
              variant="outlined"
              fullWidth
              color="error"
              onClick={handleLogout}
              sx={{
                py: 1,
                bgcolor: "white",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: 2,
                "&:hover": {
                  bgcolor: "#FEF2F2",
                  border: "1px solid rgba(239,68,68,0.9)",
                },
              }}
            >
              Log out
            </Button>
          </div>
        </div>
      </PageContainer>
    </div>
  );
};

export default UserProfile;
