import { Box, Card, Tab, Tabs } from "@mui/material";
import { tabs } from "./tabs";
import { useState } from "react";
import LoanCard from "./LoanCard";
import PageContainer from "../components/PageContainer";
import { RequestQuote } from "@mui/icons-material";
import PageHeader from "../components/PageHeader";
import { useEffect } from "react";
import { getMyLoans, renewLoan, returnBook } from "../../api/loanApi";
import { getErrorMessage } from "../../utils/getErrorMessage";
import { formatDate } from "../../utils/formatDate";
import { Link } from "react-router";

const RENEW_DAYS = 7;

const MyLoans = () => {
  const [activeTab, setActiveTab] = useState("ALL");
  const [returningId, setReturningId] = useState(null);
  const [renewingId, setRenewingId] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [actionNotice, setActionNotice] = useState(null);
  const [result, setResult] = useState({
    key: null,
    loans: [],
    total: 0,
    error: null,
  });
  const [reloadCount, setReloadCount] = useState(0);
  const requestKey = `${activeTab} | ${reloadCount}`;

  const currentTab = tabs.find((t) => t.value === activeTab);
  const status = currentTab?.statuses?.[0];

  useEffect(() => {
    let ignore = false;
    const load = async () => {
      try {
        const data = await getMyLoans({
          status,
          page: 0,
          size: 20,
        });
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: data.content,
            total: data.totalElements,
            error: null,
          });
        }
      } catch (error) {
        if (!ignore) {
          setResult({
            key: requestKey,
            loans: [],
            total: 0,
            error: getErrorMessage(error),
          });
        }
      }
    };
    load();
    return () => {
      ignore = true;
    };
  }, [requestKey, status]);

  const handleReturn = async (bookLoanId) => {
    if (!window.confirm("Return this book?")) return;
    setReturningId(bookLoanId);
    setActionError(null);
    setActionNotice(null);
    try {
      const data = await returnBook(bookLoanId);
      if (data.overdueDays > 0) {
        setActionNotice({
          type: "warning",
          text: `Returned ${data.overdueDays} days late. A fine has been added`,
        });
      } else {
        setActionNotice({ type: "success", text: "Book returned. Thank you!" });
      }
      setReloadCount((c) => c + 1);
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setReturningId(null);
    }
  };

  const handleRenew = async (bookLoanId) => {
    setRenewingId(bookLoanId);
    setActionError(null);
    setActionNotice(null);
    try {
      const updated = await renewLoan(bookLoanId, RENEW_DAYS);
      setResult((prev) => ({
        ...prev,
        loans: prev.loans.map((l) => (l.id === updated.id ? updated : l)),
      }));
      setActionNotice({
        type: "success",
        text: `Renewed. New due date: ${formatDate(updated.dueDate)}`,
      });
    } catch (error) {
      setActionError(getErrorMessage(error));
    } finally {
      setRenewingId(null);
    }
  };

  const loading = result.key !== requestKey;
  const visibleLoans = result.loans;

  const renderLoans = () => {
    // 1. Loading
    if (loading) {
      return (
        <div className="p-8 text-gray-600 text-center">Loading your loans…</div>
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

    // 3.no data
    if (visibleLoans.length === 0) {
      return (
        <p className="p-8 text-center text-gray-500">
          No loans in this category.
        </p>
      );
    }

    return (
      <>
        {actionError && (
          <div
            role="alert"
            className="p-6 rounded-xl bg-red-50 text-red-700 text-center border border-red-700 flex flex-col items-center gap-3 mb-5"
          >
            <p className="text-red-700 font-semibold">{actionError}</p>
          </div>
        )}
        <div className=" grid grid-cols-1 xl:grid-cols-2 gap-8">
          {visibleLoans.map((loan) => (
            <LoanCard
              key={loan.id}
              loan={loan}
              returningId={returningId}
              renewingId={renewingId}
              onReturn={handleReturn}
              onRenew={handleRenew}
              renewDays={RENEW_DAYS}
            />
          ))}
        </div>
      </>
    );
  };
  return (
    <div>
      <div className="min-h-screen bg-linear-to-br from-indigo-50 via-white to-purple-50 py-8">
        <PageContainer>
          {/* Header */}
          <PageHeader
            title="My Borrowed Books"
            subtitle="Manage your book loans , track due dates and renew books"
            icon={<RequestQuote sx={{ fontSize: 36, color: "#4F46E5" }} />}
          />
          {/* Card Area */}
          <Card className="mb-6">
            <Box sx={{ borderBottom: 1, borderColor: "divider" }}>
              <Tabs
                value={activeTab}
                variant="scrollable"
                scrollButtons="auto"
                allowScrollButtonsMobile
                onChange={(e, newValue) => {
                  (setActiveTab(newValue), setActionNotice(null));
                }}
                aria-label="loans-tab"
              >
                {tabs.map((tab) => (
                  <Tab
                    key={tab.label}
                    label={tab.label}
                    value={tab.value}
                    sx={{ fontWeight: 600, textTransform: "none" }}
                  />
                ))}
              </Tabs>
            </Box>
          </Card>
          {actionNotice && (
            <div
              role="status"
              className={`text-sm p-3 text-center rounded-lg mb-5 border ${actionNotice.type === "success" ? "text-green-700 border-green-700 bg-green-50" : "text-amber-700 border-amber-700 bg-amber-50"}`}
            >
              {actionNotice.type === "warning" ? (
                <>
                  {actionNotice.text}{" "}
                  <Link
                    to="/my-fines"
                    className="text-indigo-600 font-semibold hover:underline"
                  >
                    View My Fines
                  </Link>
                </>
              ) : (
                <>{actionNotice.text}</>
              )}
            </div>
          )}
          {/* Loan List  */}
          {renderLoans()}
        </PageContainer>
      </div>
    </div>
  );
};

export default MyLoans;
