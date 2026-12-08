import { CardMembership } from "@mui/icons-material";
import PageContainer from "../components/PageContainer";
import PageHeader from "../components/PageHeader";
import { formatDate } from "../../utils/formatDate";
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  TextField,
} from "@mui/material";
import { formatMoney } from "../../utils/formatMoney";
import PlanCard from "./PlanCard";
import { useState } from "react";
import { useEffect } from "react";
import {
  cancelSubscription,
  getActiveSubscription,
  subscribe,
} from "../../api/subscriptionApi";
import { getSubscriptionPlans } from "../../api/subscriptionPlanApi";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { getMyLoans } from "../../api/loanApi";

const Subscription = () => {
  const [reloadCount, setReloadCount] = useState(0);
  const [activeLoanCount, setActiveLoanCount] = useState(0);

  const [subscribingPlanId, setSubscribingPlanId] = useState(null);
  const [actionError, setActionError] = useState(null);

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState(null);

  const requestKey = `${reloadCount}`;
  const [result, setResult] = useState({
    key: null,
    plans: [],
    subscription: null,
    error: null,
  });

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const [plans, subscription] = await Promise.all([
          getSubscriptionPlans(),
          getActiveSubscription(),
        ]);
        if (!ignore) {
          setResult({
            key: requestKey,
            plans: plans,
            subscription: subscription,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            plans: [],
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
  }, [requestKey]);

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await getMyLoans({ page: 0, size: 50 });
        const loans = data.content;
        const loansCount = loans.filter((l) =>
          ["CHECKED_OUT", "OVERDUE"].includes(l.status),
        ).length;
        if (!ignore) {
          setActiveLoanCount(loansCount);
        }
      } catch {
        if (!ignore) {
          setActiveLoanCount(0);
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, []);

  const getSubscriptionStatus = (sub) => {
    if (!sub) return null;
    if (sub.cancelledAt)
      return { label: "Cancelled", classes: "bg-gray-100 text-gray-700" };
    if (sub.isExpired)
      return { label: "Expired", classes: "bg-red-100 text-red-700" };
    if (sub.isValid)
      return { label: "Active", classes: "bg-green-100 text-green-700" };
    return { label: "Inactive", classes: "bg-gray-100 text-gray-700" };
  };

  const activeSubscription = result.subscription;
  const hasActivePlan = activeSubscription !== null;
  const status = getSubscriptionStatus(activeSubscription);

  const maxBooks = activeSubscription?.maxBooksAllowed ?? 0;
  const usagePercent = maxBooks
    ? Math.min((activeLoanCount / maxBooks) * 100, 100)
    : 0;
  const atLimit = activeLoanCount >= maxBooks;

  const loading = result.key != requestKey;
  const visiblePlans = result.plans
    .filter((p) => p.active)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const handleSubscribe = async (plan) => {
    setSubscribingPlanId(plan.id);
    setActionError(null);
    try {
      const data = await subscribe(plan.id);
      if (!data.checkoutUrl) {
        throw new Error("Payment link was not created. Please try again.");
      }
      window.location.assign(data.checkoutUrl);
    } catch (error) {
      setActionError(getErrorMessage(error));
      setSubscribingPlanId(null);
    }
  };

  const handleCancelSubscription = async () => {
    setCancelBusy(true);
    setCancelError(null);
    try {
      await cancelSubscription(
        activeSubscription.id,
        cancelReason.trim() || undefined,
      );
      setCancelOpen(false);
      setReloadCount((c) => c + 1);
    } catch (error) {
      setCancelError(getErrorMessage(error));
    } finally {
      setCancelBusy(false);
    }
  };

  const renderContent = () => {
    // 1. Loading
    if (loading) {
      return (
        <div className="p-8 text-gray-600 text-center">
          Loading subscriptions…
        </div>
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
      <>
        <div className="bg-white rounded-xl shadow-md border border-gray-300 min-w-0 p-6 mb-8">
          <div className="flex flex-wrap items-start justify-between gap-8">
            {result.subscription ? (
              <>
                <div className="flex flex-col flex-1 min-w-0 gap-4">
                  <div className="flex items-center gap-3 ">
                    <span className=" text-gray-500 text-xs font-semibold uppercase tracking-wide">
                      Current Plan
                    </span>
                    {status && (
                      <span
                        className={`inline-flex px-2.5 py-0.5 font-semibold items-center gap-1.5 rounded-full text-xs ${status.classes}`}
                      >
                        ● {status.label}
                      </span>
                    )}
                  </div>
                  <div className="text-3xl font-extrabold text-gray-900">
                    {activeSubscription?.planName}
                  </div>
                  <div className="text-gray-500 text-base font-medium">
                    <span>
                      {formatDate(activeSubscription.startDate)} -
                      {formatDate(activeSubscription.endDate)} ~{" "}
                    </span>
                    <span className="font-bold text-gray-900">
                      {activeSubscription.daysRemaining} days left
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between">
                    <span className="text-xs text-gray-600 ">
                      Books on loan right now
                    </span>
                    <span className="font-semibold">
                      {activeLoanCount} of {maxBooks}
                    </span>
                  </div>
                  <LinearProgress
                    variant="determinate"
                    value={usagePercent}
                    sx={{
                      height: 10,
                      borderRadius: 5,
                      bgcolor: "#EEF2FF",
                      "& .MuiLinearProgress-bar": {
                        borderRadius: 5,
                        bgcolor: atLimit ? "#D97706" : "#4F46E5",
                      },
                    }}
                  />
                  {atLimit && (
                    <p className="text-amber-700 text-xs">
                      You've reached your plan limit. Return a book to borrow
                      another.
                    </p>
                  )}
                </div>
                <div className="ml-auto w-full sm:w-64 shrink-0 bg-gray-50 rounded-lg p-6">
                  <div className="flex flex-col gap-3 space-y-1">
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-600 text-sm ">
                        Max books at once
                      </span>
                      <span className="font-bold text-sm text-gray-900">
                        {maxBooks}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-600 text-sm ">
                        Days per book
                      </span>
                      <span className="font-bold text-sm text-gray-900">
                        {activeSubscription?.maxDaysPerBook}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-600 text-sm ">Auto-renew</span>
                      <span className="font-bold text-sm text-gray-900">
                        {activeSubscription?.autoRenew ? "On" : "Off"}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <span className="text-gray-600 text-sm ">Paid</span>
                      <span className="font-bold text-sm text-gray-900">
                        {formatMoney(activeSubscription?.price)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4">
                      <button
                        type="button"
                        className="self-start text-sm font-semibold text-red-600 hover:underline"
                        onClick={() => {
                          setCancelError(null);
                          setCancelReason("");
                          setCancelOpen(true);
                        }}
                      >
                        Cancel subscription…
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xl text-gray-600">
                You don't have an active plan. Choose one below to start
                borrowing.
              </div>
            )}
          </div>
        </div>
        <div className="text-3xl font-bold text-gray-900 my-3">
          Available Plans
        </div>
        {actionError && (
          <div
            role="alert"
            className="p-4 mb-5 rounded-xl bg-red-50 text-red-700 border border-red-700 text-center font-semibold"
          >
            {actionError}
          </div>
        )}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5 mt-2">
          {visiblePlans.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              currentPlanId={activeSubscription?.planId}
              hasActivePlan={hasActivePlan}
              onChoose={handleSubscribe}
              subscribingPlanId={subscribingPlanId}
            />
          ))}
        </div>
      </>
    );
  };
  return (
    <>
      <div className="min-h-screen bg-linear-to-br from-indigo-100 via-white to-purple-100 py-8">
        <PageContainer>
          <PageHeader
            title="Subscriptions"
            subtitle="Your plan decides how many books you can borrow and for how long"
            icon={<CardMembership sx={{ fontSize: 36, color: "#4F46E5" }} />}
          />
          {renderContent()}
        </PageContainer>
      </div>
      <Dialog
        open={cancelOpen}
        onClose={() => {
          if (!cancelBusy) setCancelOpen(false);
        }}
        fullWidth
      >
        <DialogTitle>Cancel your {activeSubscription?.planName}</DialogTitle>

        <DialogContent>
          <DialogContentText>
            Your plan ends <strong>immediately</strong>. You won't get a refund
            for the remaining days, and you won't be able to borrow books until
            you subscribe again.
          </DialogContentText>
          <TextField
            label="Reason (Optional)"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            fullWidth
            margin="normal"
          />
          {cancelError && (
            <p className="text-red-700 text-sm mt-2">{cancelError}</p>
          )}
        </DialogContent>

        <DialogActions>
          <Button variant="contained" onClick={() => setCancelOpen(false)}>
            Keep my plan
          </Button>
          <Button
            disabled={cancelBusy}
            variant="outlined"
            onClick={() => handleCancelSubscription()}
            color="error"
          >
            {cancelBusy ? "Cancelling..." : "Cancel plan"}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default Subscription;
